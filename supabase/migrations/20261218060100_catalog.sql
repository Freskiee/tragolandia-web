-- Solo para un proyecto Supabase nuevo y verificado de Tragolandia.
-- Los identificadores usados en el carrito siguen siendo texto.
create schema tg_private;
revoke all on schema tg_private from public, anon, authenticated;

create table tg_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table tg_private.admins enable row level security;
revoke all on tg_private.admins from public, anon, authenticated;

create table public.tg_media (
  id text primary key,
  kind text not null check (kind in ('image','video','audio')),
  source text not null default 'local' check (source in ('local','storage')),
  path text not null,
  title text,
  poster_path text,
  active boolean not null default true,
  published boolean not null default false,
  unique(source,path),
  check (path <> '' and path not like '%..%' and
    ((source='local' and path ~ '^/(images|media)/') or
     (source='storage' and kind='image' and path ~ '^catalog/[a-zA-Z0-9_/-]+[.](webp|avif|jpg|jpeg|png)$'))),
  check (poster_path is null or (kind='video' and poster_path like '/media/%'))
);

create table public.tg_categories (
  id text primary key, title text not null, subtitle text not null default '',
  image_id text references public.tg_media on delete set null,
  position integer not null default 0,
  active boolean not null default true, published boolean not null default false
);
create table public.tg_subcategories (
  category_id text references public.tg_categories on delete cascade,
  id text, title text not null, position integer not null default 0,
  active boolean not null default true, published boolean not null default false,
  primary key(category_id,id)
);

create table public.tg_seasons (
  id text primary key, title text not null, position integer not null default 0,
  active boolean not null default true, published boolean not null default false,
  starts_at timestamptz, ends_at timestamptz,
  check (ends_at > starts_at)
);

create table public.tg_products (
  id text primary key, slug text not null unique, name text not null,
  category_id text not null references public.tg_categories,
  subcategory_id text,
  foreign key (category_id,subcategory_id) references public.tg_subcategories(category_id,id),
  group_name text not null,
  description text,
  ingredients_text text, ingredients_pending boolean not null default true,
  check (ingredients_pending or nullif(trim(ingredients_text),'') is not null),
  -- Con precio por presentación se deja vacío el importe base.
  price_mxn numeric(10,2) check (price_mxn >= 0),
  presentation text,
  image_id text references public.tg_media on delete set null,
  video_id text references public.tg_media on delete set null,
  contains_alcohol boolean not null,
  availability text not null default 'pending' check (availability in ('available','pending','unavailable')),
  featured boolean not null default false,
  season_id text references public.tg_seasons,
  active boolean not null default true, published boolean not null default false,
  position integer not null default 0
);
create index tg_products_category on public.tg_products(category_id,subcategory_id);
create index tg_products_season on public.tg_products(season_id);
create index tg_products_image on public.tg_products(image_id);
create index tg_products_video on public.tg_products(video_id);

create table public.tg_product_categories (
  product_id text references public.tg_products on delete cascade,
  category_id text references public.tg_categories on delete cascade,
  position integer not null default 0, primary key(product_id,category_id)
);

create table public.tg_presentations (
  product_id text references public.tg_products on delete cascade,
  name text, price_mxn numeric(10,2) not null check(price_mxn >= 0),
  position integer not null default 0, active boolean not null default true,
  published boolean not null default false, primary key(product_id,name)
);
create table public.tg_variants (
  product_id text references public.tg_products on delete cascade,
  name text, display_name text, slug text unique,
  image_id text references public.tg_media on delete set null,
  position integer not null default 0,
  active boolean not null default true, published boolean not null default false,
  check ((display_name is null) = (slug is null)),
  primary key(product_id,name)
);
create index tg_variants_image on public.tg_variants(image_id);

-- Índice de componentes confirmados. El texto original conserva alternativas y notas.
create table public.tg_ingredients (
  name text primary key check(name <> '')
);
create table public.tg_product_ingredients (
  product_id text references public.tg_products on delete cascade,
  ingredient text references public.tg_ingredients(name) on update cascade,
  position integer not null default 0,
  primary key(product_id,ingredient)
);
create index tg_ingredient_links on public.tg_product_ingredients(ingredient);

create table public.tg_promotions (
  id text primary key, title text not null, description text not null, terms text,
  image_id text references public.tg_media on delete set null,
  season_id text references public.tg_seasons,
  starts_at timestamptz, ends_at timestamptz, check (ends_at > starts_at),
  active boolean not null default true, published boolean not null default false
);
create table public.tg_promotion_products (
  promotion_id text references public.tg_promotions on delete cascade,
  product_id text references public.tg_products on delete cascade,
  primary key(promotion_id,product_id)
);

-- Solo configuración pública. Las credenciales no pertenecen a estas tablas.
create table public.tg_business (
  id text primary key, name text not null, phone text, whatsapp text, address text,
  instagram text, facebook text, facebook_url text, tiktok text, map_url text,
  time_zone text not null default 'America/Mexico_City',
  active boolean not null default true, published boolean not null default false
);
create table public.tg_hours (
  business_id text references public.tg_business on delete cascade,
  iso_day smallint check(iso_day between 1 and 7),
  opens time, closes time, next_day boolean not null default false,
  primary key(business_id,iso_day),
  check ((opens is null and closes is null and not next_day)
      or (opens is not null and closes is not null and (closes < opens) = next_day and opens <> closes))
);
create table public.tg_business_media (
  business_id text references public.tg_business on delete cascade,
  media_id text references public.tg_media on delete cascade,
  slot text not null, position integer not null default 0,
  primary key(business_id,media_id)
);

-- No depender de los privilegios predeterminados de cada proyecto.
do $$
declare t text;
begin
  foreach t in array array['tg_media','tg_categories','tg_subcategories','tg_seasons',
    'tg_products','tg_product_categories','tg_presentations','tg_variants','tg_ingredients',
    'tg_product_ingredients','tg_promotions','tg_promotion_products','tg_business',
    'tg_hours','tg_business_media']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
  end loop;
end $$;
