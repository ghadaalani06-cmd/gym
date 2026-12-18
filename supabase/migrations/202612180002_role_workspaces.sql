-- Role-based workspaces and admin controls for PULSE.
-- Apply after 202612180001_initial_schema.sql.

create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

-- Prevent users from granting themselves owner/admin privileges through profile updates.
create or replace function public.guard_profile_role_change()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and not public.is_platform_admin() then
    raise exception 'Only a platform administrator can change account roles';
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_guard_role_change on public.profiles;
create trigger profiles_guard_role_change
before update on public.profiles
for each row execute function public.guard_profile_role_change();

-- Replace broad owner policies with role-aware policies.
drop policy if exists "Studio owners insert own studio" on public.studios;
create policy "Studio owners insert own studio" on public.studios
for insert to authenticated
with check (owner_id = (select auth.uid()) and public.current_app_role() = 'studio_owner');

drop policy if exists "Studio owners update own studio" on public.studios;
create policy "Studio owners update own studio" on public.studios
for update to authenticated
using (owner_id = (select auth.uid()) and public.current_app_role() = 'studio_owner')
with check (owner_id = (select auth.uid()) and public.current_app_role() = 'studio_owner');

drop policy if exists "Studio owners manage instructors" on public.instructors;
create policy "Studio owners manage instructors" on public.instructors
for all to authenticated
using (exists(select 1 from public.studios s where s.id = studio_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner')
with check (exists(select 1 from public.studios s where s.id = studio_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner');

drop policy if exists "Studio owners manage class types" on public.class_types;
create policy "Studio owners manage class types" on public.class_types
for all to authenticated
using (exists(select 1 from public.studios s where s.id = studio_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner')
with check (exists(select 1 from public.studios s where s.id = studio_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner');

drop policy if exists "Studio owners manage sessions" on public.class_sessions;
create policy "Studio owners manage sessions" on public.class_sessions
for all to authenticated
using (exists(select 1 from public.class_types c join public.studios s on s.id = c.studio_id where c.id = class_type_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner')
with check (exists(select 1 from public.class_types c join public.studios s on s.id = c.studio_id where c.id = class_type_id and s.owner_id = auth.uid()) and public.current_app_role() = 'studio_owner');

-- Platform configuration and announcements are editable only by admins.
create table if not exists public.platform_features (
  feature_key text primary key,
  label text not null,
  description text,
  enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create table if not exists public.platform_announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.platform_features enable row level security;
alter table public.platform_announcements enable row level security;

create policy "Anyone can read enabled platform features" on public.platform_features
for select to anon, authenticated using (enabled = true or public.is_platform_admin());
create policy "Admins manage platform features" on public.platform_features
for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Users can read published announcements" on public.platform_announcements
for select to anon, authenticated using (is_published = true or public.is_platform_admin());
create policy "Admins manage announcements" on public.platform_announcements
for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create policy "Admins can review profiles" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_platform_admin());
create policy "Admins can update profiles" on public.profiles
for update to authenticated using (id = auth.uid() or public.is_platform_admin())
with check (id = auth.uid() or public.is_platform_admin());

-- Seed initial feature controls (safe to re-run).
insert into public.platform_features(feature_key,label,description,enabled) values
('customer_booking','Customer class booking','Allow customers to reserve available classes.',true),
('owner_import','Spreadsheet class import','Allow studio owners to upload CSV and Excel schedules.',true),
('new_memberships','Membership plans','Show membership plans and credit packages.',true),
('waitlist','Class waitlists','Let customers join a full class waitlist.',false)
on conflict (feature_key) do nothing;
