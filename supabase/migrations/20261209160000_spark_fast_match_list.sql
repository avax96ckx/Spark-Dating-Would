-- Fetch matches, safe profile summaries and message previews in one round trip.
create or replace function public.get_user_matches()
returns table (
  match_id uuid,
  matched_at timestamptz,
  status text,
  profile_id uuid,
  username text,
  first_name text,
  age integer,
  bio text,
  photos text[],
  interests text[],
  country text,
  city text,
  gender text,
  looking_for text,
  relationship_goal text,
  verified boolean,
  last_active_at timestamptz,
  show_online_status boolean,
  languages text[],
  occupation text,
  discovery_mode text,
  boosted_until timestamptz,
  last_message_text text,
  last_message_created_at timestamptz,
  unread_count bigint
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;

  return query
  select
    m.id, m.created_at, m.status,
    p.id, p.username, p.first_name, p.age, p.bio, p.photos, p.interests,
    p.country, p.city, p.gender, p.looking_for, p.relationship_goal,
    p.verified, p.last_active_at, p.show_online_status, p.languages,
    p.occupation, p.discovery_mode, p.boosted_until,
    last_msg.text, last_msg.created_at, coalesce(unread.unread_count, 0)
  from public.matches m
  join public.user_profiles p
    on p.id = case when m.user1_id = auth.uid() then m.user2_id else m.user1_id end
  left join lateral (
    select msg.text, msg.created_at
    from public.messages msg
    where msg.match_id = m.id and msg.deleted_at is null
    order by msg.created_at desc
    limit 1
  ) last_msg on true
  left join lateral (
    select count(*) as unread_count
    from public.messages msg
    where msg.match_id = m.id
      and msg.sender_id <> auth.uid()
      and msg.read = false
      and msg.deleted_at is null
  ) unread on true
  where m.status = 'active'
    and auth.uid() in (m.user1_id, m.user2_id)
    and p.suspended = false
    and p.banned = false
    and p.deleted_at is null
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by m.last_message_at desc nulls last;
end;
$$;
revoke all on function public.get_user_matches() from public, anon;
grant execute on function public.get_user_matches() to authenticated;
