-- Remove overlapping permissive policies; keep read access and split admin/write privileges.
drop policy if exists "admins manage admin roles" on public.admin_roles;
create policy "admins insert admin roles" on public.admin_roles
for insert to authenticated with check (public.is_spark_admin());
create policy "admins update admin roles" on public.admin_roles
for update to authenticated using (public.is_spark_admin()) with check (public.is_spark_admin());
create policy "admins delete admin roles" on public.admin_roles
for delete to authenticated using (public.is_spark_admin());

drop policy if exists "admins manage app settings" on public.app_settings;
create policy "admins insert app settings" on public.app_settings
for insert to authenticated with check (public.is_spark_admin());
create policy "admins update app settings" on public.app_settings
for update to authenticated using (public.is_spark_admin()) with check (public.is_spark_admin());
create policy "admins delete app settings" on public.app_settings
for delete to authenticated using (public.is_spark_admin());

drop policy if exists "admins manage feature flags" on public.feature_flags;
create policy "admins insert feature flags" on public.feature_flags
for insert to authenticated with check (public.is_spark_admin());
create policy "admins update feature flags" on public.feature_flags
for update to authenticated using (public.is_spark_admin()) with check (public.is_spark_admin());
create policy "admins delete feature flags" on public.feature_flags
for delete to authenticated using (public.is_spark_admin());

drop policy if exists "users write own typing status" on public.typing_status;
create policy "users insert own typing status" on public.typing_status
for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.matches m where m.id = match_id and (select auth.uid()) in (m.user1_id,m.user2_id)
  )
);
create policy "users update own typing status" on public.typing_status
for update to authenticated using (
  user_id = (select auth.uid()) and exists (
    select 1 from public.matches m where m.id = match_id and (select auth.uid()) in (m.user1_id,m.user2_id)
  )
) with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.matches m where m.id = match_id and (select auth.uid()) in (m.user1_id,m.user2_id)
  )
);
create policy "users delete own typing status" on public.typing_status
for delete to authenticated using (user_id = (select auth.uid()));
