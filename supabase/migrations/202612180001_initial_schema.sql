-- PULSE fitness marketplace — initial schema
create extension if not exists pgcrypto;
create type public.app_role as enum ('member','studio_owner','instructor','admin');
create type public.booking_status as enum ('confirmed','waitlisted','cancelled','attended','no_show');
create type public.class_status as enum ('scheduled','cancelled','completed');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text,
 avatar_url text,
 phone text,
 role public.app_role not null default 'member',
 home_area text default 'Dubai',
 created_at timestamptz not null default now()
);
create table public.studios (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id),
 name text not null,
 description text,
 address text not null,
 area text not null,
 latitude double precision,
 longitude double precision,
 image_url text,
 is_verified boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.instructors (
 id uuid primary key default gen_random_uuid(),
 profile_id uuid references public.profiles(id),
 studio_id uuid not null references public.studios(id) on delete cascade,
 display_name text not null,
 bio text,
 avatar_url text,
 specialties text[] not null default '{}'
);
create table public.class_types (
 id uuid primary key default gen_random_uuid(),
 studio_id uuid not null references public.studios(id) on delete cascade,
 instructor_id uuid references public.instructors(id),
 title text not null,
 category text not null,
 description text,
 duration_minutes integer not null check(duration_minutes between 10 and 240),
 credits integer not null check(credits > 0),
 capacity integer not null check(capacity > 0),
 level text default 'All levels',
 image_url text,
 created_at timestamptz not null default now()
);
create table public.class_sessions (
 id uuid primary key default gen_random_uuid(),
 class_type_id uuid not null references public.class_types(id) on delete cascade,
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status public.class_status not null default 'scheduled',
 created_at timestamptz not null default now(),
 check(ends_at > starts_at)
);
create table public.memberships (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id),
 plan_name text not null,
 monthly_credits integer not null check(monthly_credits >= 0),
 credits_remaining integer not null check(credits_remaining >= 0),
 price_aed numeric(10,2) not null check(price_aed >= 0),
 stripe_customer_id text,
 stripe_subscription_id text,
 status text not null default 'pending' check(status in ('pending','active','past_due','cancelled','expired')),
 current_period_start timestamptz,
 current_period_end timestamptz,
 created_at timestamptz not null default now()
);
create table public.bookings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id),
 session_id uuid not null references public.class_sessions(id),
 status public.booking_status not null default 'confirmed',
 credits_charged integer not null check(credits_charged >= 0),
 booked_at timestamptz not null default now(),
 cancelled_at timestamptz,
 unique(user_id,session_id)
);
create table public.credit_ledger (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id),
 membership_id uuid references public.memberships(id),
 booking_id uuid references public.bookings(id),
 amount integer not null,
 reason text not null,
 created_at timestamptz not null default now()
);
create table public.favorites (
 user_id uuid not null references public.profiles(id) on delete cascade,
 studio_id uuid not null references public.studios(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,studio_id)
);
create index sessions_starts_at_idx on public.class_sessions(starts_at);
create index bookings_user_status_idx on public.bookings(user_id,status);
create index studios_area_idx on public.studios(area);

-- Every exposed table has RLS enabled. Public discovery is read-only for active listings;
-- owners manage only their studios; members access only their own account/booking records.
alter table public.profiles enable row level security;
alter table public.studios enable row level security;
alter table public.instructors enable row level security;
alter table public.class_types enable row level security;
alter table public.class_sessions enable row level security;
alter table public.memberships enable row level security;
alter table public.bookings enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.favorites enable row level security;

create policy "Profiles readable by owner" on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy "Profiles editable by owner" on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create policy "Studios visible when verified" on public.studios for select to anon,authenticated using (is_verified=true or owner_id=(select auth.uid()));
create policy "Studio owners insert own studio" on public.studios for insert to authenticated with check (owner_id=(select auth.uid()));
create policy "Studio owners update own studio" on public.studios for update to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
create policy "Instructors visible for verified studios" on public.instructors for select to anon,authenticated using (exists(select 1 from public.studios s where s.id=studio_id and (s.is_verified=true or s.owner_id=(select auth.uid()))));
create policy "Studio owners manage instructors" on public.instructors for all to authenticated using (exists(select 1 from public.studios s where s.id=studio_id and s.owner_id=(select auth.uid()))) with check (exists(select 1 from public.studios s where s.id=studio_id and s.owner_id=(select auth.uid())));
create policy "Class types visible for verified studios" on public.class_types for select to anon,authenticated using (exists(select 1 from public.studios s where s.id=studio_id and (s.is_verified=true or s.owner_id=(select auth.uid()))));
create policy "Studio owners manage class types" on public.class_types for all to authenticated using (exists(select 1 from public.studios s where s.id=studio_id and s.owner_id=(select auth.uid()))) with check (exists(select 1 from public.studios s where s.id=studio_id and s.owner_id=(select auth.uid())));
create policy "Sessions visible for verified studios" on public.class_sessions for select to anon,authenticated using (exists(select 1 from public.class_types c join public.studios s on s.id=c.studio_id where c.id=class_type_id and (s.is_verified=true or s.owner_id=(select auth.uid()))));
create policy "Studio owners manage sessions" on public.class_sessions for all to authenticated using (exists(select 1 from public.class_types c join public.studios s on s.id=c.studio_id where c.id=class_type_id and s.owner_id=(select auth.uid()))) with check (exists(select 1 from public.class_types c join public.studios s on s.id=c.studio_id where c.id=class_type_id and s.owner_id=(select auth.uid())));
create policy "Members read own memberships" on public.memberships for select to authenticated using (user_id=(select auth.uid()));
create policy "Members read own bookings" on public.bookings for select to authenticated using (user_id=(select auth.uid()));
create policy "Members cancel own bookings" on public.bookings for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy "Members read own credit ledger" on public.credit_ledger for select to authenticated using (user_id=(select auth.uid()));
create policy "Members manage own favorites" on public.favorites for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

-- Booking creation and credit deduction must be implemented in a server-side transaction/RPC.
-- Never allow a browser client to write memberships, ledger entries, or booking credits directly.
