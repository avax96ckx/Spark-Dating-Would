drop policy if exists "admins read messages" on public.messages;
drop policy if exists "match participants read messages" on public.messages;
create policy "participants and admins read messages" on public.messages
for select to authenticated
using (
  private.is_spark_admin()
  or exists (
    select 1 from public.matches m
    where m.id = match_id and (select auth.uid()) in (m.user1_id, m.user2_id)
  )
);
