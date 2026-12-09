-- Aggregate admin dashboard metrics in one guarded database request.
create or replace function public.get_admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare result jsonb;
begin
  if not exists (
    select 1 from public.admin_roles ar
    where ar.user_id = (select auth.uid())
  ) then
    raise exception 'Not authorized';
  end if;

  select jsonb_build_object(
    'totalUsers', (select count(*) from public.user_profiles),
    'activeToday', (select count(*) from public.user_profiles where last_active_at >= date_trunc('day', now())),
    'newThisWeek', (select count(*) from public.user_profiles where created_at >= now() - interval '7 days'),
    'totalMatches', (select count(*) from public.matches),
    'pendingReports', (select count(*) from public.reports where status = 'pending'),
    'verifiedUsers', (select count(*) from public.user_profiles where verified = true),
    'premiumUsers', (select count(*) from public.user_profiles where premium = true),
    'suspendedUsers', (select count(*) from public.user_profiles where suspended = true),
    'bannedUsers', (select count(*) from public.user_profiles where banned = true),
    'totalMessages', (select count(*) from public.messages)
  ) into result;
  return result;
end;
$$;
revoke all on function public.get_admin_dashboard_stats() from public, anon;
grant execute on function public.get_admin_dashboard_stats() to authenticated;

create index if not exists idx_user_profiles_created_at on public.user_profiles(created_at desc);
create index if not exists idx_user_profiles_last_active on public.user_profiles(last_active_at desc);
