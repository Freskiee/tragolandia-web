-- Exclusivo para la base efímera de catalog-test.mjs. Nunca aplicar en Supabase.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
create schema storage;
create table storage.buckets(id text primary key,name text unique,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text, primary key(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema auth, storage to anon, authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
-- Simular también proyectos con privilegios amplios por defecto.
alter default privileges in schema public grant all on tables to anon, authenticated;
