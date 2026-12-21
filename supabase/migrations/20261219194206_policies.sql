-- La lista de administradores solo se modifica desde una sesión de propietario.
create function tg_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from tg_private.admins where user_id = (select auth.uid()) and active)
$$;
revoke all on function tg_private.is_admin() from public, anon, authenticated;
grant usage on schema tg_private to authenticated;
grant execute on function tg_private.is_admin() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['tg_media','tg_categories','tg_subcategories','tg_seasons',
    'tg_products','tg_product_categories','tg_presentations','tg_variants','tg_ingredients',
    'tg_product_ingredients','tg_promotions','tg_promotion_products','tg_business',
    'tg_hours','tg_business_media']
  loop
    execute format('grant select on public.%I to anon, authenticated',t);
    execute format('grant insert,update,delete on public.%I to authenticated',t);
    execute format('create policy manage on public.%I for all to authenticated
      using ((select tg_private.is_admin())) with check ((select tg_private.is_admin()))',t);
  end loop;
end $$;

-- Las consultas a las tablas superiores también pasan por sus políticas RLS.
create policy browse on public.tg_business for select to anon,authenticated using (published and active);
create policy browse on public.tg_hours for select to anon,authenticated using (
  exists(select 1 from public.tg_business b where b.id=business_id)
);
create policy browse on public.tg_business_media for select to anon,authenticated using (
  exists(select 1 from public.tg_business b where b.id=business_id)
);
create policy browse on public.tg_categories for select to anon,authenticated using (published and active);
create policy browse on public.tg_subcategories for select to anon,authenticated using (
  published and active and exists(select 1 from public.tg_categories c where c.id=category_id)
);
create policy browse on public.tg_seasons for select to anon,authenticated using (
  published and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
);
create policy browse on public.tg_products for select to anon,authenticated using (
  published and active
  and exists(select 1 from public.tg_categories c where c.id=category_id)
  and (subcategory_id is null or exists(select 1 from public.tg_subcategories s
    where s.category_id=tg_products.category_id and s.id=tg_products.subcategory_id))
  and (season_id is null or exists(select 1 from public.tg_seasons s where s.id=season_id))
);
create policy browse on public.tg_product_categories for select to anon,authenticated using (
  exists(select 1 from public.tg_products p where p.id=product_id)
  and exists(select 1 from public.tg_categories c where c.id=category_id)
);
create policy browse on public.tg_presentations for select to anon,authenticated using (
  active and published and exists(select 1 from public.tg_products p where p.id=product_id)
);
create policy browse on public.tg_variants for select to anon,authenticated using (
  active and published and exists(select 1 from public.tg_products p where p.id=product_id)
);
create policy browse on public.tg_product_ingredients for select to anon,authenticated using (
  exists(select 1 from public.tg_products p where p.id=product_id)
);
create policy browse on public.tg_ingredients for select to anon,authenticated using (
  exists(select 1 from public.tg_product_ingredients pi where pi.ingredient=tg_ingredients.name)
);
create policy browse on public.tg_promotions for select to anon,authenticated using (
  published and active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
  and (season_id is null or exists(select 1 from public.tg_seasons s where s.id=season_id))
);
create policy browse on public.tg_promotion_products for select to anon,authenticated using (
  exists(select 1 from public.tg_products p where p.id=product_id)
  and exists(select 1 from public.tg_promotions promo where promo.id=promotion_id)
);
create policy browse on public.tg_media for select to anon,authenticated using (
  published and active and (
    exists(select 1 from public.tg_products p where p.image_id=tg_media.id or p.video_id=tg_media.id)
    or exists(select 1 from public.tg_variants v where v.image_id=tg_media.id)
    or exists(select 1 from public.tg_categories c where c.image_id=tg_media.id)
    or exists(select 1 from public.tg_promotions promo where promo.image_id=tg_media.id)
    or exists(select 1 from public.tg_business_media b where b.media_id=tg_media.id)
  )
);
