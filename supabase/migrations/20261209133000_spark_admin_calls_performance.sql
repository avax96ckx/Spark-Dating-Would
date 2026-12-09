-- Spark Dating World: admin compatibility, call signalling authorization, and hot-path indexes
alter table public.user_profiles
  add column if not exists education text,
  add column if not exists show_read_receipts boolean not null default true,
  add column if not exists profile_completeness integer not null default 0;
alter table public.reports add column if not exists admin_notes text;
alter table public.matches
  add column if not exists unmatched_at timestamptz,
  add column if not exists unmatched_by uuid references auth.users(id) on delete set null;
alter table public.verifications
  add column if not exists document_url text,
  add column if not exists admin_notes text;

create or replace function public.get_my_admin_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.admin_roles
  where user_id = (select auth.uid())
  limit 1;
$$;
revoke all on function public.get_my_admin_role() from public, anon;
grant execute on function public.get_my_admin_role() to authenticated;

create index if not exists idx_matches_user1_status_activity
  on public.matches(user1_id, status, last_message_at desc);
create index if not exists idx_matches_user2_status_activity
  on public.matches(user2_id, status, last_message_at desc);
create index if not exists idx_messages_match_created
  on public.messages(match_id, created_at desc) where deleted_at is null;
create index if not exists idx_messages_unread_by_match
  on public.messages(match_id, sender_id, read) where read = false;
create index if not exists idx_likes_recipient_created
  on public.likes(to_user_id, created_at desc);
create index if not exists idx_reports_status_created
  on public.reports(status, created_at desc);
create index if not exists idx_notifications_user_unread
  on public.notifications(user_id, read, created_at desc);

-- Private Realtime call signalling: only participants in a match may join its call topic.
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
    else false
  end
);
