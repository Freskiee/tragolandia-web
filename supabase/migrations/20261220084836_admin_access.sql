-- Solo expone un booleano calculado para la sesión actual.
-- La autorización de lectura y escritura de cada tabla sigue en sus políticas RLS.
create function public.tg_is_admin() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select tg_private.is_admin()
$$;
revoke all on function public.tg_is_admin() from public, anon, authenticated;
grant execute on function public.tg_is_admin() to authenticated;
