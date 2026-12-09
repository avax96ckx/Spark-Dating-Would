-- Keep the SECURITY DEFINER policy helper out of the exposed API schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter function public.is_spark_admin() set schema private;
alter function private.is_spark_admin() security definer;
alter function private.is_spark_admin() set search_path = public, pg_temp;
revoke all on function private.is_spark_admin() from public, anon;
grant execute on function private.is_spark_admin() to authenticated;

-- The admin role RPC reads only the caller's own role under its RLS policy.
alter function public.get_my_admin_role() security invoker;

-- Admin metrics can use invoker permissions when administrators have explicit read access.
drop policy if exists "admins read messages" on public.messages;
create policy "admins read messages" on public.messages
for select to authenticated using (private.is_spark_admin());
alter function public.get_admin_dashboard_stats() security invoker;
