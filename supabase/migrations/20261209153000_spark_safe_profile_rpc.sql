-- Safe, parameterized profile discovery RPC.
-- The returned projection deliberately excludes email, date of birth and precise coordinates.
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
  id uuid,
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
  boosted_until timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  return query
  select
    p.id, p.username, p.first_name, p.age, p.bio, p.photos, p.interests,
    p.country, p.city, p.gender, p.looking_for, p.relationship_goal,
    p.verified, p.last_active_at, p.show_online_status, p.languages,
    p.occupation, p.discovery_mode, p.boosted_until
  from public.user_profiles p
  where p.suspended = false
    and p.banned = false
    and p.deleted_at is null
    and p.pause_dating = false
    and (p_profile_ids is null or p.id = any(p_profile_ids))
    and (p_profile_ids is not null or p.id <> auth.uid())
    and (p_profile_ids is not null or not (p.id = any(coalesce(p_exclude_ids, '{}'::uuid[]))))
    and (p_country is null or p_country = '' or p.country = p_country)
    and (
      p_mode not in ('nearby','country')
      or p_country is null or p_country = '' or p.country = p_country
    )
    and (
      p_mode <> 'africa'
      or p.country = any(array[
        'TZ','KE','UG','RW','BI','NG','GH','ZA','ET','EG','MA','SN','CI','CM',
        'ZM','ZW','MZ','AO','MW','SD','TN','LY','DZ','BF','GN','MG','NE','SL',
        'SO','SS','ML','TD','NA','BW','LS','SZ','DJ','ER','GM','GW','LR','MR',
        'MU','CV','KM','GA','GQ','CG','CD','CF','ST','SC','BJ','TG'
      ]::text[])
    )
    and (p_gender is null or p_gender = '' or p_gender = 'everyone' or p.gender = p_gender)
    and (p_relationship_goal is null or p_relationship_goal = '' or p.relationship_goal = p_relationship_goal)
    and (p_language is null or p_language = '' or p.languages @> array[p_language]::text[])
    and (not p_verified_only or p.verified = true)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.id)
         or (b.blocker_id = p.id and b.blocked_id = auth.uid())
    )
  order by (p.boosted_until > now()) desc nulls last, p.last_active_at desc nulls last, p.id
  offset case when p_profile_ids is null then greatest(p_page,0) * least(greatest(p_page_size,1),60) else 0 end
  limit case when p_profile_ids is null then least(greatest(p_page_size,1),60) else 100 end;
end;
$$;
revoke all on function public.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) from public, anon;
grant execute on function public.get_public_profiles(uuid[],uuid[],text,text,text,text,text,boolean,integer,integer) to authenticated;
