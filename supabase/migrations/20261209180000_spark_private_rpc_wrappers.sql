-- Move privileged data access routines into the non-exposed private schema.
alter function public.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) set schema private;
alter function private.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) security definer;
alter function private.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) set search_path = public, pg_temp;
revoke all on function private.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) from public, anon;
grant execute on function private.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) to authenticated;

create or replace function public.get_public_profiles(
  p_exclude_ids uuid[] default '{}'::uuid[],
  p_profile_ids uuid[] default null,
  p_country text default null,
  p_mode text default 'worldwide',
  p_gender text default null,
  p_relationship_goal text default null,
  p_language text default null,
  p_verified_only boolean default false,
  p_page integer default 0,
  p_page_size integer default 24
)
returns table (
  id uuid, username text, first_name text, age integer, bio text, photos text[],
  interests text[], country text, city text, gender text, looking_for text,
  relationship_goal text, verified boolean, last_active_at timestamptz,
  show_online_status boolean, languages text[], occupation text,
  discovery_mode text, boosted_until timestamptz
)
language sql
stable
security invoker
set search_path = public, private, pg_temp
as $$
  select * from private.get_public_profiles(
    p_exclude_ids, p_profile_ids, p_country, p_mode, p_gender,
    p_relationship_goal, p_language, p_verified_only, p_page, p_page_size
  );
$$;
revoke all on function public.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) from public, anon;
grant execute on function public.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) to authenticated;

alter function public.get_user_matches() set schema private;
alter function private.get_user_matches() security definer;
alter function private.get_user_matches() set search_path = public, pg_temp;
revoke all on function private.get_user_matches() from public, anon;
grant execute on function private.get_user_matches() to authenticated;

create or replace function public.get_user_matches()
returns table (
  match_id uuid, matched_at timestamptz, status text, profile_id uuid,
  username text, first_name text, age integer, bio text, photos text[],
  interests text[], country text, city text, gender text, looking_for text,
  relationship_goal text, verified boolean, last_active_at timestamptz,
  show_online_status boolean, languages text[], occupation text,
  discovery_mode text, boosted_until timestamptz, last_message_text text,
  last_message_created_at timestamptz, unread_count bigint
)
language sql
stable
security invoker
set search_path = public, private, pg_temp
as $$
  select * from private.get_user_matches();
$$;
revoke all on function public.get_user_matches() from public, anon;
grant execute on function public.get_user_matches() to authenticated;
