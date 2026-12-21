-- Auditoría de solo lectura. Ejecutar desde una sesión administrativa para ver los permisos efectivos.
with targets as (
  select c.oid, n.nspname, c.relname, c.relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where c.relkind in ('r', 'p') and (
    (n.nspname = 'public' and left(c.relname, 3) = 'tg_') or
    (n.nspname = 'tg_private' and c.relname = 'admins')
  )
)
select t.nspname as schema_name, t.relname as table_name, t.relrowsecurity as rls,
  has_table_privilege('anon', t.oid, 'SELECT') as anon_read,
  has_table_privilege('anon', t.oid, 'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
    or has_any_column_privilege('anon', t.oid, 'INSERT, UPDATE, REFERENCES') as anon_write,
  has_table_privilege('authenticated', t.oid, 'SELECT') as signed_read,
  has_table_privilege('authenticated', t.oid, 'INSERT')
    and has_table_privilege('authenticated', t.oid, 'UPDATE')
    and has_table_privilege('authenticated', t.oid, 'DELETE') as signed_dml,
  has_table_privilege('authenticated', t.oid, 'TRUNCATE, REFERENCES, TRIGGER') as signed_extra,
  (select count(*) from pg_policy where polrelid = t.oid) as policies,
  exists (
    select 1 from pg_policies p
    where p.schemaname = t.nspname and p.tablename = t.relname
      and p.cmd = 'SELECT' and p.policyname = 'browse' and 'anon' = any(p.roles)
      and 'authenticated' = any(p.roles) and p.qual is not null
  ) as read_policy,
  exists (
    select 1 from pg_policies p
    where p.schemaname = t.nspname and p.tablename = t.relname
      and p.cmd = 'ALL' and p.policyname = 'manage' and p.roles = array['authenticated']::name[]
      and p.qual like '%is_admin()%' and p.with_check like '%is_admin()%'
  ) as admin_policy
from targets t
order by t.nspname, t.relname;
