-- Punto de lectura futuro para getCatalog(). Usa los permisos y RLS del solicitante.
-- La interfaz actual entiende las rutas locales. Las fotos privadas necesitarán
-- resolver la URL de Storage en el servidor antes de activar esa fuente.
create function public.tg_catalog() returns jsonb
language sql stable security invoker set search_path = ''
as $$
select jsonb_build_object(
  'categories', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',c.id,'title',c.title,'subtitle',c.subtitle,'image',m.path
    ) order by c.position,c.id)
    from public.tg_categories c
    left join public.tg_media m on m.id=c.image_id and m.source='local'
  ),'[]'),
  'seasons', coalesce((
    select jsonb_agg(jsonb_build_object('id',id,'title',title,'active',active)
                     order by position,id) from public.tg_seasons
  ),'[]'),
  'products', coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id',p.id,'name',p.name,'slug',p.slug,'categoryId',p.category_id,
        'relatedCategories',array(select category_id from public.tg_product_categories
          where product_id=p.id order by position,category_id),
        'group',p.group_name,'description',coalesce(p.description,p.ingredients_text,''),
        'ingredients',p.ingredients_text,'ingredientsPending',p.ingredients_pending,
        'priceMXN',coalesce(p.price_mxn,formats.first_price),
        'presentation',p.presentation,'presentations',coalesce(formats.items,'[]'),
        'variants',coalesce(options.names,'[]'),'image',photo.path,
        'containsAlcohol',p.contains_alcohol,'availability',p.availability,
        'featured',p.featured,'season',p.season_id,'active',p.active
      )
      || case when p.subcategory_id is null then '{}'::jsonb
              else jsonb_build_object('subcategory',p.subcategory_id) end
      || case when options.details is null then '{}'::jsonb
              else jsonb_build_object('variantDetails',options.details) end
      || case when video.id is null then '{}'::jsonb else jsonb_build_object(
            'preparationVideo',jsonb_build_object('id',video.id,'title',video.title)) end
      order by p.position,p.id
    )
    from public.tg_products p
    left join public.tg_media photo on photo.id=p.image_id and photo.source='local'
    left join public.tg_media video on video.id=p.video_id
    cross join lateral (
      select jsonb_agg(jsonb_build_object('name',name,'priceMXN',price_mxn) order by position,name) items,
             (array_agg(price_mxn order by position,name))[1] first_price
      from public.tg_presentations where product_id=p.id
    ) formats
    cross join lateral (
      select jsonb_agg(v.name order by v.position,v.name) names,
        jsonb_object_agg(v.name,jsonb_build_object('name',v.display_name,'slug',v.slug,'image',m.path))
          filter(where v.display_name is not null) details
      from public.tg_variants v left join public.tg_media m on m.id=v.image_id and m.source='local'
      where v.product_id=p.id
    ) options
    where coalesce(p.price_mxn,formats.first_price) is not null
  ),'[]')
)
$$;
revoke all on function public.tg_catalog() from public, anon, authenticated;
grant execute on function public.tg_catalog() to anon, authenticated;
