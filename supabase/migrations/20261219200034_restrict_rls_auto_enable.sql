-- El disparador ensure_rls mantiene su función. En réplicas sin el disparador
-- gestionado por Supabase puede no existir esta función.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end
$$;
