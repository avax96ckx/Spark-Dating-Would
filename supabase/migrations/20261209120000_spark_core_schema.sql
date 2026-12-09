-- Spark Dating World initial database schema
create extension if not exists pgcrypto;

create table public.user_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text,
 username text not null,
 first_name text,
 date_of_birth date,
 age integer check (age is null or age between 18 and 100),
 bio text,
 photos text[] not null default '{}',
 interests text[] not null default '{}',
 country text, city text, gender text, looking_for text, relationship_goal text,
 verified boolean not null default false,
 last_active_at timestamptz not null default now(),
 show_online_status boolean not null default true,
 languages text[] not null default '{}',
 occupation text, discovery_mode text not null default 'worldwide',
 boosted_until timestamptz,
 pause_dating boolean not null default false,
 suspended boolean not null default false,
 banned boolean not null default false,
 deleted_at timestamptz,
 onboarding_completed boolean not null default false,
 premium boolean not null default false,
 preferred_language text not null default 'en',
 avatar_url text,
 latitude double precision, longitude double precision,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create table public.admin_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'admin',
 created_at timestamptz not null default now()
);

create or replace function public.is_spark_admin()
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$ select exists(select 1 from public.admin_roles where user_id=(select auth.uid())); $$;
revoke all on function public.is_spark_admin() from public, anon;
grant execute on function public.is_spark_admin() to authenticated;

create view public.public_profiles with (security_barrier=true) as
select id, username, first_name, age, bio, photos, interests, country, city,
 gender, looking_for, relationship_goal, verified, last_active_at,
 show_online_status, languages, occupation, discovery_mode, boosted_until,
 avatar_url, created_at
from public.user_profiles
where suspended=false and banned=false and deleted_at is null and pause_dating=false;

create table public.swipes (
 id uuid primary key default gen_random_uuid(),
 swiper_id uuid not null references public.user_profiles(id) on delete cascade,
 swiped_profile_id uuid not null references public.user_profiles(id) on delete cascade,
 direction text not null check(direction in ('left','right','super')),
 created_at timestamptz not null default now(),
 unique(swiper_id,swiped_profile_id), check(swiper_id<>swiped_profile_id)
);
create table public.likes (
 id uuid primary key default gen_random_uuid(),
 from_user_id uuid not null references public.user_profiles(id) on delete cascade,
 to_user_id uuid not null references public.user_profiles(id) on delete cascade,
 type text not null default 'like' check(type in ('like','super_like')),
 created_at timestamptz not null default now(),
 unique(from_user_id,to_user_id), check(from_user_id<>to_user_id)
);
create table public.passes (
 id uuid primary key default gen_random_uuid(),
 from_user_id uuid not null references public.user_profiles(id) on delete cascade,
 to_user_id uuid not null references public.user_profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(from_user_id,to_user_id), check(from_user_id<>to_user_id)
);
create table public.matches (
 id uuid primary key default gen_random_uuid(),
 user1_id uuid not null references public.user_profiles(id) on delete cascade,
 user2_id uuid not null references public.user_profiles(id) on delete cascade,
 status text not null default 'active' check(status in ('active','unmatched','blocked')),
 last_message_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 unique(user1_id,user2_id), check(user1_id<user2_id)
);
create table public.blocks (
 id uuid primary key default gen_random_uuid(),
 blocker_id uuid not null references public.user_profiles(id) on delete cascade,
 blocked_id uuid not null references public.user_profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(blocker_id,blocked_id), check(blocker_id<>blocked_id)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 match_id uuid not null references public.matches(id) on delete cascade,
 sender_id uuid not null references public.user_profiles(id) on delete cascade,
 text text not null default '',
 read boolean not null default false, read_at timestamptz,
 message_type text not null default 'text', attachment_url text,
 reply_to text, edited_at timestamptz, deleted_at timestamptz,
 status text not null default 'sent', created_at timestamptz not null default now()
);
create table public.typing_status (
 match_id uuid not null references public.matches(id) on delete cascade,
 user_id uuid not null references public.user_profiles(id) on delete cascade,
 updated_at timestamptz not null default now(), primary key(match_id,user_id)
);
create table public.app_settings (
 key text primary key, value jsonb not null default 'null'::jsonb,
 updated_at timestamptz not null default now()
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.user_profiles(id) on delete cascade,
 type text not null default 'system', title text not null, body text,
 data jsonb not null default '{}'::jsonb, read boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.reports (
 id uuid primary key default gen_random_uuid(),
 reporter_id uuid not null references public.user_profiles(id) on delete cascade,
 reported_id uuid not null references public.user_profiles(id) on delete cascade,
 reason text not null, details text, status text not null default 'pending',
 created_at timestamptz not null default now(), check(reporter_id<>reported_id)
);
create table public.verifications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references public.user_profiles(id) on delete cascade,
 status text not null default 'pending',
 updated_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create table public.feature_flags (
 name text primary key, enabled boolean not null default false,
 description text not null default '', updated_at timestamptz not null default now()
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 admin_id uuid references auth.users(id) on delete set null,
 action text not null, target_type text, target_id text,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create or replace function public.create_mutual_match()
returns trigger language plpgsql security definer
set search_path=public,pg_temp as $$
declare a uuid; b uuid;
begin
 if exists(select 1 from public.likes where from_user_id=new.to_user_id and to_user_id=new.from_user_id) then
  a:=least(new.from_user_id,new.to_user_id); b:=greatest(new.from_user_id,new.to_user_id);
  insert into public.matches(user1_id,user2_id) values(a,b) on conflict(user1_id,user2_id) do nothing;
 end if;
 return new;
end; $$;
revoke all on function public.create_mutual_match() from public,anon,authenticated;
create trigger likes_create_mutual_match after insert or update of type on public.likes
for each row execute function public.create_mutual_match();

create or replace function public.bump_match_last_message()
returns trigger language plpgsql security definer
set search_path=public,pg_temp as $$
begin update public.matches set last_message_at=new.created_at where id=new.match_id; return new; end; $$;
revoke all on function public.bump_match_last_message() from public,anon,authenticated;
create trigger messages_bump_match after insert on public.messages
for each row execute function public.bump_match_last_message();

alter table public.user_profiles enable row level security;
alter table public.admin_roles enable row level security;
alter table public.swipes enable row level security;
alter table public.likes enable row level security;
alter table public.passes enable row level security;
alter table public.matches enable row level security;
alter table public.blocks enable row level security;
alter table public.messages enable row level security;
alter table public.typing_status enable row level security;
alter table public.app_settings enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.verifications enable row level security;
alter table public.feature_flags enable row level security;
alter table public.audit_logs enable row level security;

create policy "profile owner or admin reads profile" on public.user_profiles for select to authenticated
using(id=(select auth.uid()) or public.is_spark_admin());
create policy "user creates own profile" on public.user_profiles for insert to authenticated
with check(id=(select auth.uid()));
create policy "user updates own profile or admin" on public.user_profiles for update to authenticated
using(id=(select auth.uid()) or public.is_spark_admin())
with check(id=(select auth.uid()) or public.is_spark_admin());
grant select on public.public_profiles to authenticated;

create policy "admin roles visible to owner or admin" on public.admin_roles for select to authenticated
using(user_id=(select auth.uid()) or public.is_spark_admin());
create policy "admins manage admin roles" on public.admin_roles for all to authenticated
using(public.is_spark_admin()) with check(public.is_spark_admin());

create policy "users read own swipes" on public.swipes for select to authenticated using(swiper_id=(select auth.uid()));
create policy "users create own swipes" on public.swipes for insert to authenticated with check(swiper_id=(select auth.uid()));
create policy "users update own swipes" on public.swipes for update to authenticated using(swiper_id=(select auth.uid())) with check(swiper_id=(select auth.uid()));
create policy "users delete own swipes" on public.swipes for delete to authenticated using(swiper_id=(select auth.uid()));

create policy "users read likes involving them" on public.likes for select to authenticated using(from_user_id=(select auth.uid()) or to_user_id=(select auth.uid()));
create policy "users create own likes" on public.likes for insert to authenticated with check(from_user_id=(select auth.uid()));
create policy "users update own likes" on public.likes for update to authenticated using(from_user_id=(select auth.uid())) with check(from_user_id=(select auth.uid()));
create policy "users delete own likes" on public.likes for delete to authenticated using(from_user_id=(select auth.uid()));

create policy "users read own passes" on public.passes for select to authenticated using(from_user_id=(select auth.uid()));
create policy "users create own passes" on public.passes for insert to authenticated with check(from_user_id=(select auth.uid()));
create policy "users update own passes" on public.passes for update to authenticated using(from_user_id=(select auth.uid())) with check(from_user_id=(select auth.uid()));
create policy "users delete own passes" on public.passes for delete to authenticated using(from_user_id=(select auth.uid()));

create policy "participants read matches" on public.matches for select to authenticated
using((select auth.uid()) in (user1_id,user2_id) or public.is_spark_admin());
create policy "participants update matches" on public.matches for update to authenticated
using((select auth.uid()) in (user1_id,user2_id) or public.is_spark_admin())
with check((select auth.uid()) in (user1_id,user2_id) or public.is_spark_admin());

create policy "users read blocks involving them" on public.blocks for select to authenticated
using(blocker_id=(select auth.uid()) or blocked_id=(select auth.uid()));
create policy "users create own blocks" on public.blocks for insert to authenticated with check(blocker_id=(select auth.uid()));
create policy "users update own blocks" on public.blocks for update to authenticated using(blocker_id=(select auth.uid())) with check(blocker_id=(select auth.uid()));
create policy "users remove own blocks" on public.blocks for delete to authenticated using(blocker_id=(select auth.uid()));

create policy "match participants read messages" on public.messages for select to authenticated
using(exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)));
create policy "match participants send messages" on public.messages for insert to authenticated
with check(sender_id=(select auth.uid()) and exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)));
create policy "match participants update messages" on public.messages for update to authenticated
using(exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)))
with check(exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)));

create policy "match participants read typing" on public.typing_status for select to authenticated
using(exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)));
create policy "users write own typing status" on public.typing_status for all to authenticated
using(user_id=(select auth.uid()) and exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)))
with check(user_id=(select auth.uid()) and exists(select 1 from public.matches m where m.id=match_id and (select auth.uid()) in (m.user1_id,m.user2_id)));

create policy "authenticated read app settings" on public.app_settings for select to authenticated using(true);
create policy "admins manage app settings" on public.app_settings for all to authenticated using(public.is_spark_admin()) with check(public.is_spark_admin());

create policy "users read own notifications" on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy "users update own notifications" on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy "users delete own notifications" on public.notifications for delete to authenticated using(user_id=(select auth.uid()));
create policy "users create own notifications" on public.notifications for insert to authenticated with check(user_id=(select auth.uid()));

create policy "reporter or admin reads reports" on public.reports for select to authenticated using(reporter_id=(select auth.uid()) or public.is_spark_admin());
create policy "users submit reports" on public.reports for insert to authenticated with check(reporter_id=(select auth.uid()));
create policy "admins update reports" on public.reports for update to authenticated using(public.is_spark_admin()) with check(public.is_spark_admin());

create policy "user or admin reads verifications" on public.verifications for select to authenticated using(user_id=(select auth.uid()) or public.is_spark_admin());
create policy "users submit verification" on public.verifications for insert to authenticated with check(user_id=(select auth.uid()));
create policy "users update verification request" on public.verifications for update to authenticated
using(user_id=(select auth.uid()) or public.is_spark_admin())
with check(user_id=(select auth.uid()) or public.is_spark_admin());

create policy "authenticated read feature flags" on public.feature_flags for select to authenticated using(true);
create policy "admins manage feature flags" on public.feature_flags for all to authenticated using(public.is_spark_admin()) with check(public.is_spark_admin());
create policy "admins read audit logs" on public.audit_logs for select to authenticated using(public.is_spark_admin());
create policy "admins write audit logs" on public.audit_logs for insert to authenticated with check(public.is_spark_admin());

grant select,insert,update,delete on public.user_profiles,public.admin_roles,public.swipes,
 public.likes,public.passes,public.matches,public.blocks,public.messages,public.typing_status,
 public.app_settings,public.notifications,public.reports,public.verifications,public.feature_flags,
 public.audit_logs to authenticated;

insert into public.app_settings(key,value) values('global_premium_enabled','true'::jsonb)
on conflict(key) do nothing;

insert into storage.buckets(id,name,public) values('profile-photos','profile-photos',true)
on conflict(id) do update set public=excluded.public;
create policy "profile owner uploads photos" on storage.objects for insert to authenticated
with check(bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "profile owner updates photos" on storage.objects for update to authenticated
using(bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "profile owner deletes photos" on storage.objects for delete to authenticated
using(bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
