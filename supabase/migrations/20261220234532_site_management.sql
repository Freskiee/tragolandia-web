-- 7.3. Ampliaciones aditivas. Ninguna fila del catálogo se actualiza al instalar.
-- source=local indica una URL del mismo sitio. /media/files/ resuelve el objeto privado.
alter table public.tg_media
 add column alt text not null default '',
 add column bytes integer not null default 0 check (bytes between 0 and 4000000),
 add column season_id text references public.tg_seasons;
alter table public.tg_business add column settings jsonb not null default '{}' check (jsonb_typeof(settings)='object');
alter table public.tg_promotions
 add column video_id text, -- Se valida en tg_save_site. Una segunda FK rompería el embed tg_media(path) de 7.2.
 add column deal jsonb not null default '{}' check (jsonb_typeof(deal)='object');
create index tg_promo_video on public.tg_promotions(video_id);
create index tg_media_season on public.tg_media(season_id);

-- Bucket privado nuevo. Si el identificador ya existe, se cancela la migración.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('tragolandia-assets','tragolandia-assets',false,4000000,array['image/webp','video/mp4','audio/mpeg']);

-- Una URL de Storage sólo se entrega si existe una referencia visible por RLS.
create policy tg_site_assets on public.tg_media for select to anon,authenticated using (
 active and published and (
  exists(select from public.tg_promotions p where p.video_id=tg_media.id)
  or exists(select from public.tg_business b where
   (b.settings#>>'{musica,audio}'=tg_media.id and b.settings#>>'{musica,enabled}'='true')
   or ((b.settings#>'{inicio,reels}') ? tg_media.id and b.settings#>'{inicio,sections}' @> '[{"key":"reels","show":true}]')
   or exists(select from jsonb_array_elements(b.settings#>'{inicio,banners}') a where a->>'media'=tg_media.id
     and (a->>'starts_at' is null or (a->>'starts_at')::timestamptz<=now())
     and (a->>'ends_at' is null or (a->>'ends_at')::timestamptz>now())
     and (a->>'season'='' or exists(select from public.tg_seasons s where s.id=a->>'season')) ))
 )
);
create policy tg_assets_read on storage.objects for select to anon,authenticated using (
 bucket_id='tragolandia-assets' and exists(select from public.tg_media m
  where m.path='/media/files/'||storage.objects.name and m.active and m.published)
);
create policy tg_assets_review on storage.objects for select to authenticated using (
 bucket_id='tragolandia-assets' and (select tg_private.is_admin())
);
create policy tg_assets_upload on storage.objects for insert to authenticated with check (
 bucket_id='tragolandia-assets' and (select tg_private.is_admin())
 and name ~ '^[a-f0-9]{64}[.](webp|mp4|mp3)$'
);
-- Objetos inmutables. Ni el cliente ni el panel reciben UPDATE ni DELETE en este bucket.
create function tg_private.protect_asset() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='DELETE' then raise exception 'archive_only'; end if;
 if old.id<>new.id or old.kind<>new.kind then raise exception 'immutable_asset'; end if;
 if old.path<>new.path and exists(select from public.tg_business_media where media_id=old.id and slot='logo') then
  raise exception 'protected_logo'; end if;
 if (not new.active or not new.published) and (
   exists(select from public.tg_products where image_id=old.id or video_id=old.id)
   or exists(select from public.tg_variants where image_id=old.id)
   or exists(select from public.tg_categories where image_id=old.id)
   or exists(select from public.tg_promotions where image_id=old.id or video_id=old.id)
   or exists(select from public.tg_business_media where media_id=old.id)
   or exists(select from public.tg_business b where b.settings#>>'{musica,audio}'=old.id
    or (b.settings#>'{inicio,reels}') ? old.id
    or exists(select from jsonb_array_elements(b.settings#>'{inicio,banners}') a where a->>'media'=old.id))
 ) then raise exception 'asset_in_use'; end if;
 return new;
end $$;
revoke all on function tg_private.protect_asset() from public,anon,authenticated;
create trigger protect_asset before update or delete on public.tg_media
 for each row execute function tg_private.protect_asset();

-- También se utiliza en la tienda. RLS decide qué filas puede ver el invocador.
create function public.tg_site() returns jsonb language sql stable security invoker set search_path='' as $$
with snapshot as (
 select jsonb_build_object(
  'negocio',(to_jsonb(b)-array['id','time_zone','active','published','settings'])||
    coalesce(b.settings->'negocio','{}')||jsonb_build_object('hours',array(
     select jsonb_build_object('opens',to_char(h.opens,'HH24:MI'),'closes',to_char(h.closes,'HH24:MI'))
      from public.tg_hours h where h.business_id=b.id order by iso_day)),
  'inicio',coalesce(b.settings->'inicio','{}'),
  'musica',coalesce(b.settings->'musica','{}'),
  'servicio',coalesce(b.settings->'servicio','{}'),
  'multimedia',array(select to_jsonb(m)-'source' from public.tg_media m order by id),
  'slots',array(select to_jsonb(l)-'business_id' from public.tg_business_media l where l.business_id=b.id order by position,media_id),
  'promociones',array(select to_jsonb(p) from public.tg_promotions p order by id)
 ) data from public.tg_business b where id='tragolandia'
)
select data||jsonb_build_object('revision',md5(data::text)) from snapshot
$$;
revoke all on function public.tg_site() from public,anon,authenticated;
grant execute on function public.tg_site() to anon,authenticated;

-- Una operación por transacción, mismo bloqueo que tg_save_catalog.
create function public.tg_save_site(section text, revision text, draft jsonb)
returns text language plpgsql volatile security invoker set search_path='' as $$
declare
 k text:=draft->>'id';
 p public.tg_promotions;
 m public.tg_media;
 x jsonb;
 t jsonb;
 amount numeric;
 targets text[];
begin
 if tg_private.is_admin() is not true then raise insufficient_privilege; end if;
 if current_setting('transaction_isolation')<>'read committed' then raise exception 'invalid_isolation'; end if;
 perform pg_advisory_xact_lock(72102,1);
 if revision is null or revision is distinct from (public.tg_site()->>'revision') then raise exception 'stale_catalog'; end if;
 if jsonb_typeof(draft) is distinct from 'object' or octet_length(draft::text)>80000 then raise exception 'invalid_data'; end if;
 if section in ('multimedia','promociones') and (k is null or k!~'^[a-zA-Z0-9_.-]{1,120}$'
   or not (draft ?& array['active','published','season_id','title']) or nullif(trim(draft->>'title'),'') is null)
   then raise exception 'incomplete_form'; end if;
 if section='multimedia' then
  if not (draft ?& array['bytes','path','kind','alt']) then raise exception 'incomplete_form'; end if;
  m:=jsonb_populate_record(null::public.tg_media,draft);
  if not exists(select from public.tg_media where id=k and path=m.path and bytes=m.bytes and kind=m.kind) then
   if m.path !~ '^/media/files/[a-f0-9]{64}[.](webp|mp4|mp3)$' or m.bytes<=0
    or split_part(m.path,'.',2)<>(case m.kind when 'image' then 'webp' when 'audio' then 'mp3' else 'mp4' end)
    or not exists(select from storage.objects o where o.bucket_id='tragolandia-assets' and '/media/files/'||o.name=m.path)
    then raise exception 'invalid_file'; end if;
  end if;
  insert into public.tg_media(id,kind,path,title,alt,bytes,season_id,active,published)
  values(k,m.kind,m.path,m.title,m.alt,m.bytes,m.season_id,m.active,m.published)
  on conflict(id) do update set kind=m.kind,path=m.path,title=m.title,alt=m.alt,bytes=m.bytes,season_id=m.season_id,
   active=m.active,published=m.published,poster_path=case when tg_media.path=m.path then tg_media.poster_path end;
 elsif section='promociones' then
  if not (draft ?& array['image_id','video_id','description','terms','starts_at','ends_at','deal']) then raise exception 'incomplete_form'; end if;
  p:=jsonb_populate_record(null::public.tg_promotions,draft);
  if p.deal is null or not (p.deal ?& array['mode','amount','targets','days','from','to','places','position'])
   or jsonb_typeof(p.deal->'targets') is distinct from 'array'
   or coalesce(p.deal->>'mode','') not in ('info','fixed','price','percent','pair','bundle')
   or (p.deal->>'mode'<>'info' and jsonb_array_length(p.deal->'targets')=0)
   or jsonb_typeof(p.deal->'days') is distinct from 'array' or jsonb_array_length(p.deal->'days')=0
   or exists(select from jsonb_array_elements_text(p.deal->'days') d where d !~ '^[1-7]$')
   or exists(select from jsonb_array_elements(p.deal->'targets') with ordinality a(v,i)
    join jsonb_array_elements(p.deal->'targets') with ordinality b(v,i) on a.i<b.i
    and a.v->>'product'=b.v->>'product'
    and (a.v->>'option'='' or b.v->>'option'='' or a.v->>'option'=b.v->>'option')) or nullif(trim(p.description),'') is null then raise exception 'invalid_offer'; end if;
  amount:=(p.deal->>'amount')::numeric;
  if p.deal->>'mode' in ('fixed','price','percent','bundle') and
    (amount is null or amount<=0 or amount>99999999 or amount<>round(amount,2) or (p.deal->>'mode'='percent' and amount>100))
   then raise exception 'invalid_amount'; end if;
  if (p.image_id is not null and not exists(select from public.tg_media where id=p.image_id and active and published and kind='image'))
   or (p.video_id is not null and not exists(select from public.tg_media where id=p.video_id and active and published and kind='video'))
   then raise exception 'invalid_file'; end if;
  for t in select * from jsonb_array_elements(p.deal->'targets') loop
   if not (t ?& array['product','option','qty']) or (t->>'qty')::int not between 1 and 100
    or not exists(select from public.tg_products where id=t->>'product')
    or (t->>'option'<>'' and not exists(select from public.tg_variants where product_id=t->>'product' and name=t->>'option' and active and published)
     and not exists(select from public.tg_presentations where product_id=t->>'product' and name=t->>'option' and active and published))
    then raise exception 'invalid_target'; end if;
  end loop;
  targets:=array(select distinct a->>'product' from jsonb_array_elements(p.deal->'targets') a);
  insert into public.tg_promotions select (p).* on conflict(id) do update
   set title=p.title,description=p.description,terms=p.terms,image_id=p.image_id,season_id=p.season_id,
   starts_at=p.starts_at,ends_at=p.ends_at,active=p.active,published=p.published,video_id=p.video_id,deal=p.deal;
  -- Solo enlaces de esta promoción que ya no figuran en la selección revisada.
  delete from public.tg_promotion_products where promotion_id=k and not (product_id=any(targets));
  insert into public.tg_promotion_products(promotion_id,product_id) select k,unnest(targets) on conflict do nothing;
 elsif section in ('negocio','musica','servicio','inicio') then
  x:=draft;
  if section='negocio' then
   if not(draft ?& array['name','phone','address','instagram','facebook','facebook_url','tiktok','map_url','whatsapp','hours','manual','special','closure','contact'])
     or jsonb_array_length(draft->'hours') is distinct from 7
     or exists(select from jsonb_array_elements(draft->'hours') h where not(h ?& array['opens','closes'])) or draft->>'whatsapp' !~ '^https://wa[.]me/[1-9][0-9]{7,14}$'
     or draft->>'manual' not in ('auto','open','closed') or draft->>'map_url' not like 'https://%'
     or draft->>'facebook_url' not like 'https://%' then raise exception 'invalid_business'; end if;
   update public.tg_business set name=draft->>'name',phone=draft->>'phone',address=draft->>'address',
    whatsapp=draft->>'whatsapp',facebook=draft->>'facebook',facebook_url=draft->>'facebook_url',instagram=draft->>'instagram',
    tiktok=draft->>'tiktok',map_url=draft->>'map_url' where id='tragolandia';
   update public.tg_hours h set opens=a,closes=b,next_day=coalesce(b<a,false) from (
    select (v->>'opens')::time a,(v->>'closes')::time b,n from jsonb_array_elements(draft->'hours') with ordinality d(v,n)
   ) z where h.iso_day=z.n and h.business_id='tragolandia';
   x:=jsonb_build_object('manual',draft->'manual','special',draft->'special','closure',draft->'closure','contact',draft->'contact');
  elsif section='musica' then
   if not(draft ?& array['audio','title','volume','enabled']) or (draft->>'volume')::int not between 0 and 100
    or not exists(select from public.tg_media where id=draft->>'audio' and active and published and kind='audio')
    then raise exception 'invalid_file'; end if;
  elsif section='inicio' then
   if not(draft ?& array['sections','banners','notice','reels'])
    or exists(select from jsonb_array_elements(draft->'banners') v where not exists(select from public.tg_media where id=v->>'media' and active and published and kind='image')
     or (v->>'season'<>'' and not exists(select from public.tg_seasons where id=v->>'season')))
    or exists(select from jsonb_array_elements_text(draft->'reels') v where not exists(select from public.tg_media where id=v and active and published and kind='video'))
    then raise exception 'invalid_file'; end if;
  elsif not(draft ?& array['delivery','pickup','minimum','cost','free','notice','coverage','terms'])
    or least((draft->>'minimum')::numeric,(draft->>'free')::numeric,(draft->>'cost')::numeric)<0 then raise exception 'invalid_delivery';
  end if;
  update public.tg_business set settings=jsonb_set(settings,array[section],x,true) where id='tragolandia';
 else raise exception 'unknown_section';
 end if;
 return public.tg_site()->>'revision';
end $$;
revoke all on function public.tg_save_site(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.tg_save_site(text,text,jsonb) to authenticated;
