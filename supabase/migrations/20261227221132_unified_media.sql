-- 7.8.1. Entradas adicionales, sin cambiar contratos 7.7 ni datos originales.
create table public.tg_positions (
 destination text primary key,
 media text references public.tg_media(id) on delete restrict,
 alt text not null default '' check(length(alt)<=400),
 check(destination in ('blue','red','white','facade','inside','ducks','events','eventVideo','social')
 or destination ~ '^poster:[a-zA-Z0-9._-]{1,120}$')
);
create table tg_private.media_history(destination text primary key, items jsonb not null);
create table tg_private.pending_media(path text primary key, started timestamptz default now());
do $$
declare t text;
begin
 foreach t in array array['public.tg_positions','tg_private.media_history','tg_private.pending_media'] loop
  execute format('alter table %s enable row level security',t);
  execute format('revoke all on %s from public,anon,authenticated',t);
  execute format('grant select,insert,update on %s to authenticated',t);
  execute format('create policy manage on %s for all to authenticated using ((select tg_private.is_admin())) with check ((select tg_private.is_admin()))',t);
 end loop;
end $$;
grant delete on tg_private.pending_media to authenticated;
grant select on public.tg_positions to anon;
create policy visible_position on public.tg_positions for select to anon,authenticated using (
 media is not null and exists(select from public.tg_business b where b.id='tragolandia' and b.active and b.published
 and (destination='social' or case when destination like 'poster:%' then
  exists(select from public.tg_products p where p.video_id=substr(destination,8))
  or exists(select from public.tg_promotions p where p.video_id=substr(destination,8))
  or ((b.settings#>'{inicio,reels}') ? substr(destination,8) and b.settings#>'{inicio,sections}' @> '[{"key":"reels","show":true}]')

 else b.settings#>'{inicio,sections}' is null or b.settings#>'{inicio,sections}' @> jsonb_build_array(jsonb_build_object('show',true,'key',
 case when destination in ('blue','white','red') then 'hero' when destination in ('events','eventVideo') then 'events' else 'venue' end)) end))
);
create policy assigned on public.tg_media for select to anon,authenticated using (
 active and published and exists(select from public.tg_positions where media=tg_media.id)
);

create function tg_private.media_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(72102,1);
 if tg_table_name='tg_media' then
  if (not new.active or not new.published) and exists(select from public.tg_positions where media=old.id)
  then raise exception 'asset_in_use'; end if;
  -- El cliente 7.7 confirma en su interfaz antes de llamar a tg_save_site.
  -- Conservar el objeto que sale de uso, aun cuando caduque el historial corto.
  if new.path<>old.path and old.path like '/media/files/%' then
   insert into tg_private.pending_media(path) values(old.path) on conflict do nothing;
  end if;
  if new.path<>old.path then delete from tg_private.pending_media where path=new.path; end if;
 elsif new.media is not null then
  if not exists(select from public.tg_media where id=new.media and active and published and
    kind=case when new.destination='eventVideo' then 'video' else 'image' end)
   or (new.destination like 'poster:%' and not exists(select from public.tg_media where kind='video' and id=substr(new.destination,8)))
   then raise exception 'invalid_file'; end if;
 end if;
 return new;
end $$;
create trigger check_position before insert or update on public.tg_positions for each row execute function tg_private.media_guard();
create trigger protect_position before update on public.tg_media for each row execute function tg_private.media_guard();

create function tg_private.remember_media(k text,v jsonb) returns void language sql security invoker set search_path='' as $$
 insert into tg_private.media_history as h values(k,jsonb_build_array(v))
 on conflict(destination) do update set items=(jsonb_build_array(v)||h.items)-5
$$;
create function tg_private.media_log() returns trigger language plpgsql security invoker set search_path='' as $$
declare a jsonb:=to_jsonb(old); b jsonb:=to_jsonb(new); k text; col text; i int;
begin
 if tg_table_name='tg_positions' then
   if a is distinct from b then perform tg_private.remember_media(a->>'destination',a); end if;
 elsif tg_table_name='tg_media' then
   if a->>'path'<>b->>'path' then perform tg_private.remember_media('file:'||(a->>'id'),a); end if;
 elsif tg_table_name='tg_business' then
   foreach col in array array['banners','reels'] loop
    i:=0;
    for k in select case when col='banners' then value->>'media' else value#>>'{}' end from jsonb_array_elements(a#>array['settings','inicio',col]) loop
     if k is not null and a#>array['settings','inicio',col,i::text] is distinct from b#>array['settings','inicio',col,i::text]
     then perform tg_private.remember_media(col||':'||i,jsonb_build_object('media',k)); end if;
     i:=i+1;
    end loop;
   end loop;
   if a#>>'{settings,musica,audio}' is distinct from b#>>'{settings,musica,audio}' then
    perform tg_private.remember_media('song',jsonb_build_object('media',a#>>'{settings,musica,audio}')); end if;
 else
   k:=substr(tg_table_name,4)||':'||coalesce(a->>'id',(a->>'product_id')||':'||(a->>'name'));
   foreach col in array array['image_id','video_id'] loop
    if a->>col is not null and a->>col is distinct from b->>col then
      perform tg_private.remember_media(k||':'||col,jsonb_build_object('media',a->>col)); end if;
   end loop;
 end if;
 return new;
end $$;
do $$ declare t text; begin
 foreach t in array array['positions','media','products','variants','categories','promotions','business'] loop
 execute format('create trigger log_media after update on public.tg_%s for each row execute function tg_private.media_log()',t);
 end loop;
end $$;
create function public.tg_media_site() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare data jsonb:=public.tg_site(); positions jsonb; history jsonb;
begin
 select coalesce(jsonb_object_agg(destination,jsonb_build_object('media',media,'alt',alt)),'{}') into positions from public.tg_positions;
 if current_user='authenticated' then
   if tg_private.is_admin() then
    select jsonb_object_agg(destination,items) into history from tg_private.media_history;
   end if;
 end if;
 return data||jsonb_build_object('positions',positions,'history',coalesce(history,'{}'),'revision',md5((data->>'revision')||positions::text));
end $$;
create function public.tg_reserve_media(resource text) returns void language plpgsql security invoker set search_path='' as $$
begin
 if not tg_private.is_admin() then raise insufficient_privilege; end if;
 if resource !~ '^/media/files/[a-f0-9]{64}[.](webp|mp4|mp3)$' then raise exception 'invalid_file'; end if;
 insert into tg_private.pending_media(path) values(resource) on conflict do nothing;
end $$;
create function public.tg_save_media(section text, revision text, draft jsonb, assignments jsonb, confirmation text)
returns jsonb language plpgsql volatile security invoker set search_path='' as $$
declare k text; v jsonb; prev jsonb; id_key text:=draft->>'id';
begin
 if not tg_private.is_admin() then raise insufficient_privilege; end if;
 perform pg_advisory_xact_lock(72102,1);
 if revision is null or revision is distinct from (public.tg_media_site()->>'revision') then raise exception 'stale_catalog'; end if;
 if section='multimedia' then
  if exists(select from public.tg_media where id=id_key and path<>draft->>'path') then
   if confirmation is distinct from id_key then raise exception 'confirm_global'; end if;
  end if;
  if draft ? 'restore' then
   select items->((draft->>'restore')::int) into prev from tg_private.media_history where destination='file:'||id_key;
   if prev is null or (prev->>'path' like '/media/files/%' and not exists(select from storage.objects where bucket_id='tragolandia-assets' and '/media/files/'||name=prev->>'path')) then raise exception 'invalid_file'; end if;
   if confirmation is distinct from id_key then raise exception 'confirm_global'; end if;
   update public.tg_media set path=prev->>'path',poster_path=prev->>'poster_path',bytes=(prev->>'bytes')::int,alt=prev->>'alt' where id=id_key;
   select to_jsonb(m) into draft from public.tg_media m where id=id_key;
  end if;
 end if;
 perform public.tg_save_site(section,public.tg_site()->>'revision',draft);
 if section='multimedia' then delete from tg_private.pending_media where path=draft->>'path'; end if;
 for k,v in select * from jsonb_each(assignments) loop
  if v is null or jsonb_typeof(v) is distinct from 'object' or jsonb_typeof(v->'media') not in ('string','null') or not (v ? 'media') or not (
    (section='inicio' and k in ('facade','blue','white','red','inside','ducks','events','eventVideo'))
    or (section='negocio' and k='social')
    or (section='multimedia' and k='poster:'||id_key and draft->>'kind'='video')
  ) then raise exception 'invalid_file'; end if;
  insert into public.tg_positions(destination,media,alt) values(k,v->>'media',coalesce(v->>'alt',''))
  on conflict(destination) do update set media=excluded.media,alt=excluded.alt;
 end loop;
 return public.tg_media_site();
end $$;
create function public.tg_save_product_media(section text,original jsonb,draft jsonb)
returns text language plpgsql volatile security invoker set search_path='' as $$
declare k text; video text:=draft->>'video_id';
begin
 if not tg_private.is_admin() then raise insufficient_privilege; end if;
 k:=public.tg_save_catalog(section,original,case when draft ? 'clear_fields' then jsonb_set(draft,'{clear_fields}',(draft->'clear_fields')-'video_id') else draft end);
 if section='products' and draft ? 'video_id' and video is distinct from (original->>'video_id') then
  if video is null and not coalesce((draft->'clear_fields') ? 'video_id',false) then raise exception 'unconfirmed_clear'; end if;
  if video is not null and not exists(select from public.tg_media where id=video and kind='video' and active and published) then raise exception 'invalid_file'; end if;
  update public.tg_products set video_id=video where id=k;
 end if;
 return k;
end $$;
revoke all on function tg_private.media_guard(),tg_private.media_log(),tg_private.remember_media(text,jsonb),
 public.tg_media_site(),public.tg_save_media(text,text,jsonb,jsonb,text),public.tg_save_product_media(text,jsonb,jsonb),public.tg_reserve_media(text) from public,anon,authenticated;
grant execute on function public.tg_media_site() to anon,authenticated;
grant execute on function tg_private.remember_media(text,jsonb),public.tg_save_media(text,text,jsonb,jsonb,text),public.tg_save_product_media(text,jsonb,jsonb),public.tg_reserve_media(text) to authenticated;
