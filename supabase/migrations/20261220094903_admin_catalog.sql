-- Clasificación de categorías nuevas. Las originales conservan su interpretación.
alter table public.tg_categories add column drink_kind text
 check (drink_kind in ('alcohol','free','food'));

create function public.tg_admin_catalog() returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
begin
 if not tg_private.is_admin() then raise insufficient_privilege; end if;
 return jsonb_build_object(
  'categories', array(select to_jsonb(c) from public.tg_categories c order by position,id),
  'subcategories', array(select to_jsonb(s) from public.tg_subcategories s order by position,category_id,id),
  'seasons', array(select to_jsonb(s)||jsonb_build_object('members',array(
    select id from public.tg_products where season_id=s.id order by id
  )) from public.tg_seasons s order by position,id),
  'images', array(select jsonb_build_object('id',id,'path',path) from public.tg_media
    where source='local' and kind='image' and published and active order by path),
  'products', array(select to_jsonb(p)||jsonb_build_object(
    'related',array(select category_id from public.tg_product_categories where product_id=p.id order by position,category_id),
    'components',array(select ingredient from public.tg_product_ingredients where product_id=p.id order by position,ingredient),
    'formats',array(select jsonb_build_object('name',name,'price_mxn',price_mxn)
      from public.tg_presentations where product_id=p.id and active and published order by position,name),
    'variants',array(select jsonb_build_object('name',name,'display_name',display_name,'image_id',image_id)
      from public.tg_variants where product_id=p.id and active and published order by position,name)
  ) from public.tg_products p order by position,id)
 );
end
$$;

-- Una llamada corresponde a una transacción. El panel envía la versión que abrió.
create function public.tg_save_catalog(section text, original jsonb, draft jsonb) returns text
language plpgsql volatile security invoker set search_path = ''
as $$
declare
 k text:=draft->>'id';
 parent text:=draft->>'category_id';
 prior jsonb;
 cat_type text;
 prod public.tg_products;
 title_text text:=btrim(draft->>'title');
 pos integer;
 enabled boolean;
 shown boolean;
 new_price numeric;
 fields text[];
 target text:=case when section='price' then 'products' else section end;
 selected_ids text[];
 changes text[];
 rel text;
begin
 if not tg_private.is_admin() then raise insufficient_privilege; end if;
 if section is null or target not in ('products','categories','subcategories','seasons')
   or jsonb_typeof(draft) is distinct from 'object' or jsonb_typeof(draft->'id') is distinct from 'string'
   or k !~ '^[a-zA-Z0-9_-]{1,80}$' then raise exception 'invalid_data'; end if;

 -- La lectura de la versión debe ser posterior a la espera del bloqueo. En Supabase
 -- las RPC usan READ COMMITTED. Rechazar snapshots fijos en lugar de aceptar datos viejos.
 if current_setting('transaction_isolation') <> 'read committed' then raise exception 'invalid_isolation'; end if;
 perform pg_advisory_xact_lock(72102,1);
 select row_data into prior from jsonb_array_elements(public.tg_admin_catalog()->target) row_data
  where row_data->>'id'=k and (target<>'subcategories' or row_data->>'category_id'=parent);
 if prior is distinct from original then raise exception 'stale_catalog'; end if;

 -- Acción de precio estricta: una sola columna de una sola fila. No se acepta
 -- el resto del formulario aquí. El original sí debe ser la ficha completa.
 if section='price' then
   if prior is null or jsonb_typeof(draft->'price_mxn') is distinct from 'number'
     or draft - array['id','price_mxn','format_name'] <> '{}'::jsonb
     then raise exception 'invalid_price'; end if;
   new_price:=(draft->>'price_mxn')::numeric;
   if new_price<0 or new_price>=100000000 or round(new_price,2)<>new_price
     then raise exception 'invalid_price'; end if;
   if draft ? 'format_name' then
     if jsonb_typeof(draft->'format_name') is distinct from 'string' then raise exception 'invalid_price'; end if;
     update public.tg_presentations set price_mxn=new_price
     where product_id=k and name=draft->>'format_name' and active and published;
   else
     update public.tg_products set price_mxn=new_price
     where id=k and price_mxn is not null and jsonb_array_length(prior->'formats')=0;
   end if;
   if not found then raise exception 'invalid_price_target'; end if;
   return k;
 end if;

 -- Ausente no significa vacío. Los campos opcionales deben llegar aunque valgan null.
 fields:=case section
  when 'products' then array['name','category_id','subcategory_id','group_name','description',
    'ingredients_text','ingredients_pending','price_mxn','presentation','image_id','contains_alcohol',
    'availability','featured','season_id','components','formats','variants','related']
  when 'categories' then array['title','subtitle','image_id','drink_kind']
  when 'subcategories' then array['title','category_id']
  when 'seasons' then array['title','starts_at','ends_at','members'] end;
 fields:=fields||array['id','position','active','published'];
 if not (draft ?& fields) or jsonb_typeof(draft->'position')<>'number'
   or jsonb_typeof(draft->'active')<>'boolean' or jsonb_typeof(draft->'published')<>'boolean'
   or (section<>'products' and (jsonb_typeof(draft->'title')<>'string' or coalesce(title_text,'')=''))
 then raise exception 'incomplete_form'; end if;
 if exists(select 1 from unnest(fields) a
    where a in ('category_id','subcategory_id','image_id','season_id','availability','subtitle','drink_kind','starts_at','ends_at')
      and jsonb_typeof(draft->a) not in ('string','null'))
    then raise exception 'invalid_data'; end if;
 pos:=(draft->>'position')::integer;
 enabled:=(draft->>'active')::boolean;
 shown:=(draft->>'published')::boolean;
 if pos<0 then raise exception 'invalid_data'; end if;

 -- Una petición con controles que se vaciaron por error tampoco debe borrar
 -- valores anteriores. La interfaz debe enumerar esos campos en clear_fields.
 if prior is not null then
   changes:=array(select a from unnest(fields) a
     where nullif(btrim(prior->>a),'') is not null and nullif(btrim(draft->>a),'') is null order by a);
   if changes is distinct from array(select a from jsonb_array_elements_text(draft->'clear_fields') a order by 1)
     then raise exception 'unconfirmed_clear'; end if;
 end if;

 -- Comparación explícita de bajas. Si falta una lista o no se confirman
 -- exactamente las referencias que desaparecen, la transacción se cancela.
 foreach rel in array case section when 'seasons' then array['members']
   when 'products' then array['related','components','formats','variants'] else array[]::text[] end
 loop
   if jsonb_typeof(draft->rel) is distinct from 'array' then raise exception 'invalid_data'; end if;
   if rel in ('members','related','components') and exists(
    select 1 from jsonb_array_elements(draft->rel) v
     where jsonb_typeof(v)<>'string' or btrim(v#>>'{}')='')
   then raise exception 'invalid_list'; end if;
   if exists(select 1 from jsonb_array_elements(draft->rel) v
       group by lower(btrim(coalesce(v->>'name',v#>>'{}'))) having count(*)>1)
     then raise exception 'duplicate_entry'; end if;
   changes:=array(select coalesce(v->>'name',v#>>'{}') from jsonb_array_elements(prior->rel) v
      except select coalesce(v->>'name',v#>>'{}') from jsonb_array_elements(draft->rel) v order by 1);
   if changes is distinct from array(select a from jsonb_array_elements_text(draft->'withdraw'->rel) a order by 1)
     then raise exception 'unconfirmed_removal'; end if;
 end loop;
 if section='seasons' then
  if jsonb_typeof(draft->'members') is distinct from 'array' then raise exception 'invalid_data'; end if;
  selected_ids:=array(select jsonb_array_elements_text(draft->'members'));
  if cardinality(selected_ids)<>(select count(*) from public.tg_products
      where id=any(selected_ids) and (season_id is null or season_id=k)) then
    raise exception 'conflicting_season';
  end if;
  insert into public.tg_seasons(id,title,position,active,published,starts_at,ends_at)
  values(k,title_text,pos,enabled,shown,(draft->>'starts_at')::timestamptz,(draft->>'ends_at')::timestamptz)
  on conflict(id) do update set title=excluded.title,position=pos,active=enabled,published=shown,
    starts_at=excluded.starts_at,ends_at=excluded.ends_at;
  update public.tg_products set season_id=null where season_id=k and id in (select jsonb_array_elements_text(draft->'withdraw'->'members'));
  update public.tg_products set season_id=k where id=any(selected_ids) and season_id is null;

 elsif section='subcategories' then
  insert into public.tg_subcategories(category_id,id,title,position,active,published)
  values(parent,k,title_text,pos,enabled,shown)
  on conflict(category_id,id) do update set title=excluded.title,position=pos,active=enabled,published=shown;

 elsif section='categories' then
  if prior is not null and (draft->>'drink_kind') is distinct from (prior->>'drink_kind')
    or prior is null and coalesce(draft->>'drink_kind','') not in ('alcohol','free')
  then raise exception 'invalid_kind'; end if;
  if draft->>'image_id' is not null and not exists(
    select 1 from public.tg_media where id=draft->>'image_id' and active and published and kind='image' and source='local')
  then raise exception 'invalid_image'; end if;
  insert into public.tg_categories(id,title,subtitle,position,image_id,active,published,drink_kind)
  values(k,title_text,draft->>'subtitle',pos,draft->>'image_id',enabled,shown,draft->>'drink_kind')
  on conflict(id) do update set title=excluded.title,subtitle=excluded.subtitle,
     position=pos,image_id=excluded.image_id,active=enabled,published=shown;

 else
  if jsonb_typeof(draft->'name')<>'string' or jsonb_typeof(draft->'group_name')<>'string'
    or jsonb_typeof(draft->'ingredients_text') not in ('string','null')
    or jsonb_typeof(draft->'description') not in ('string','null')
    or jsonb_typeof(draft->'presentation') not in ('string','null')
    or jsonb_typeof(draft->'ingredients_pending')<>'boolean'
    or jsonb_typeof(draft->'contains_alcohol')<>'boolean' or jsonb_typeof(draft->'featured')<>'boolean'
    or jsonb_typeof(draft->'price_mxn') not in ('number','null')
    or round((draft->>'price_mxn')::numeric,2)<>(draft->>'price_mxn')::numeric
    or exists(select from jsonb_array_elements(draft->'formats') f
      where not (f ?& array['name','price_mxn']) or jsonb_typeof(f->'name')<>'string'
        or jsonb_typeof(f->'price_mxn')<>'number'
        or round((f->>'price_mxn')::numeric,2)<>(f->>'price_mxn')::numeric)
    or exists(select from jsonb_array_elements(draft->'variants') v
      where not (v ?& array['name','display_name','image_id']) or jsonb_typeof(v->'name')<>'string'
        or jsonb_typeof(v->'display_name') not in ('string','null')
        or jsonb_typeof(v->'image_id') not in ('string','null'))
  then raise exception 'incomplete_form'; end if;

  -- Es posible cambiar la receta escrita sin tocar el índice. Por eso se exige
  -- confirmación del texto final y de su índice, además de las bajas nominales.
  if prior is not null and (draft->'ingredients_text' is distinct from prior->'ingredients_text'
      or draft->'components' is distinct from prior->'components')
    and draft->'confirm_ingredients' is distinct from jsonb_build_object(
      'text',draft->'ingredients_text','components',draft->'components')
  then raise exception 'unconfirmed_ingredients'; end if;
  -- Una variante conservada no pierde su imagen o denominación por un null accidental.
  if exists (select from jsonb_array_elements(prior->'variants') a
    join jsonb_array_elements(draft->'variants') b on a->>'name'=b->>'name'
    where ((a->>'image_id' is not null and b->>'image_id' is null)
        or (a->>'display_name' is not null and nullif(btrim(b->>'display_name'),'') is null))
      and not coalesce((draft->'clear_variant_fields') @> jsonb_build_array(b),false))
    then raise exception 'unconfirmed_clear'; end if;
  prod:=jsonb_populate_record(null::public.tg_products,draft);
  select coalesce(drink_kind,case when id='sin-alcohol' then 'free'
    when id in ('helados','botanas') then 'food' else 'alcohol' end) into cat_type
    from public.tg_categories where id=parent;
  if cat_type is null or prod.contains_alcohol is distinct from (cat_type='alcohol')
    or exists(select 1 from public.tg_categories where id in (select jsonb_array_elements_text(draft->'related'))
      and (id=parent or coalesce(drink_kind,case when id='sin-alcohol' then 'free'
      when id in ('helados','botanas') then 'food' else 'alcohol' end)<>cat_type))
  then raise exception 'invalid_kind'; end if;
  if nullif(btrim(prod.name),'') is null or nullif(btrim(prod.group_name),'') is null
    or jsonb_typeof(draft->'related') is distinct from 'array'
    or jsonb_typeof(draft->'components') is distinct from 'array'
    or jsonb_typeof(draft->'formats') is distinct from 'array'
    or jsonb_typeof(draft->'variants') is distinct from 'array'
    or (jsonb_array_length(draft->'formats')>0)<>(prod.price_mxn is null)
    or (prod.price_mxn is null and jsonb_array_length(draft->'variants')>0)
    or (k='tg-092' and prod.price_mxn is not null)
    or (k='tg-090' and jsonb_array_length(draft->'variants')=0)
  then raise exception 'invalid_options'; end if;
  if exists (select 1 from public.tg_products p where p.id<>k and p.contains_alcohol=prod.contains_alcohol
      and lower(btrim(p.name))=lower(btrim(prod.name)))
    or k<>'tg-090' and lower(btrim(prod.name)) in ('caguama preparada','cerveza caguama preparada','la mamalona')
  then raise exception 'duplicate_product'; end if;
  if exists(select 1 from (
    select prod.image_id as img union all select v->>'image_id' from jsonb_array_elements(draft->'variants') v
   ) refs where img is not null and not exists(select 1 from public.tg_media
      where id=img and source='local' and active and published and kind='image'))
  then raise exception 'invalid_image'; end if;
  if exists(select from jsonb_array_elements(draft->'variants') v
      where nullif(btrim(v->>'name'),'') is null or
        ((v->>'display_name') is null)<>((draft->'variants'->0->>'display_name') is null))
    or exists(select from jsonb_array_elements(draft->'formats') f where nullif(btrim(f->>'name'),'') is null)
  then raise exception 'invalid_options'; end if;

  -- El slug y el video de una ficha existente no cambian desde este editor.
  prod.slug:=coalesce(prior->>'slug','producto-'||k);
  prod.video_id:=prior->>'video_id';
  insert into public.tg_products select (prod).*
  on conflict(id) do update set name=excluded.name,category_id=excluded.category_id,
   subcategory_id=excluded.subcategory_id,group_name=excluded.group_name,description=excluded.description,
   ingredients_text=excluded.ingredients_text,ingredients_pending=excluded.ingredients_pending,
   price_mxn=excluded.price_mxn,presentation=excluded.presentation,image_id=excluded.image_id,
   contains_alcohol=excluded.contains_alcohol,availability=excluded.availability,featured=excluded.featured,
   season_id=excluded.season_id,active=enabled,published=shown,position=pos;

  -- Las dos bajas físicas se limitan a vínculos confirmados por clave compuesta.
  -- Se conservan la ficha del producto, el ingrediente maestro y las opciones retiradas.
  if draft->'related' is distinct from prior->'related' then
   if jsonb_array_length(draft->'withdraw'->'related')>0 then
    delete from public.tg_product_categories where product_id=k
      and category_id in (select jsonb_array_elements_text(draft->'withdraw'->'related'));
   end if;
   insert into public.tg_product_categories as link(product_id,category_id,position)
    select k,cat,n-1 from jsonb_array_elements_text(draft->'related') with ordinality a(cat,n)
    on conflict(product_id,category_id) do update set position=excluded.position
    where link.position is distinct from excluded.position;
  end if;
  if draft->'components' is distinct from prior->'components' then
   insert into public.tg_ingredients(name) select jsonb_array_elements_text(draft->'components') on conflict do nothing;
   if jsonb_array_length(draft->'withdraw'->'components')>0 then
    delete from public.tg_product_ingredients where product_id=k
      and ingredient in (select jsonb_array_elements_text(draft->'withdraw'->'components'));
   end if;
   insert into public.tg_product_ingredients as link(product_id,ingredient,position)
    select k,ingredient,n-1 from jsonb_array_elements_text(draft->'components') with ordinality a(ingredient,n)
    on conflict(product_id,ingredient) do update set position=excluded.position
    where link.position is distinct from excluded.position;
  end if;
  if draft->'formats' is distinct from prior->'formats' then
   update public.tg_presentations set active=false where product_id=k and active and published
    and name in (select jsonb_array_elements_text(draft->'withdraw'->'formats'));
   insert into public.tg_presentations as old(product_id,name,price_mxn,position,active,published)
    select k,f->>'name',(f->>'price_mxn')::numeric,n-1,true,true
    from jsonb_array_elements(draft->'formats') with ordinality a(f,n)
    on conflict(product_id,name) do update set price_mxn=excluded.price_mxn,position=excluded.position,active=true,published=true
     where (old.price_mxn,old.position,old.active,old.published)
        is distinct from (excluded.price_mxn,excluded.position,true,true);
  end if;
  if draft->'variants' is distinct from prior->'variants' then
   update public.tg_variants set active=false where product_id=k and active and published
    and name in (select jsonb_array_elements_text(draft->'withdraw'->'variants'));
   insert into public.tg_variants as old(product_id,name,display_name,slug,image_id,position,active,published)
    select k,v->>'name',v->>'display_name',case when v->>'display_name' is not null then 'var-'||gen_random_uuid()::text end,
     v->>'image_id',n-1,true,true from jsonb_array_elements(draft->'variants') with ordinality a(v,n)
    on conflict(product_id,name) do update set display_name=excluded.display_name,
     slug=case when excluded.display_name is not null then coalesce(old.slug,excluded.slug) end,
     image_id=excluded.image_id,position=excluded.position,active=true,published=true
     where (old.display_name,old.image_id,old.position,old.active,old.published)
        is distinct from (excluded.display_name,excluded.image_id,excluded.position,true,true);
  end if;
 end if;
 return k;
end
$$;
revoke all on function public.tg_admin_catalog(), public.tg_save_catalog(text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.tg_admin_catalog(), public.tg_save_catalog(text,jsonb,jsonb) to authenticated;
