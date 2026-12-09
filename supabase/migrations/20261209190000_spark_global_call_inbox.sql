-- Allow authenticated users to receive one-to-one call invitations in their private inbox.
drop policy if exists "match participants receive call signals" on realtime.messages;
create policy "match participants receive call signals"
on realtime.messages for select to authenticated
using (
  case
    when realtime.topic() ~ '^call:[0-9a-fA-F-]{36}$' then exists (
      select 1 from public.matches m
      where m.id = substring(realtime.topic() from 6)::uuid
        and (select auth.uid()) in (m.user1_id, m.user2_id)
        and m.status = 'active'
    )
    when realtime.topic() ~ '^call-inbox:[0-9a-fA-F-]{36}$' then
      substring(realtime.topic() from 12)::uuid = (select auth.uid())
    else false
  end
);

drop policy if exists "match participants send call signals" on realtime.messages;
create policy "match participants send call signals"
on realtime.messages for insert to authenticated
with check (
  case
    when realtime.topic() ~ '^call:[0-9a-fA-F-]{36}$' then exists (
      select 1 from public.matches m
      where m.id = substring(realtime.topic() from 6)::uuid
        and (select auth.uid()) in (m.user1_id, m.user2_id)
        and m.status = 'active'
    )
    when realtime.topic() ~ '^call-inbox:[0-9a-fA-F-]{36}$' then exists (
      select 1 from public.matches m
      where m.status = 'active'
        and (
          (m.user1_id = (select auth.uid()) and m.user2_id = substring(realtime.topic() from 12)::uuid)
          or
          (m.user2_id = (select auth.uid()) and m.user1_id = substring(realtime.topic() from 12)::uuid)
        )
    )
    else false
  end
);
