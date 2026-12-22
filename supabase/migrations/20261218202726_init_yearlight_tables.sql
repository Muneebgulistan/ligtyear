-- Yearlight 2027 Planner: per-user cloud plans + shared early-user reviews
-- Follows Supabase Postgres & RLS best practices.

create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goals jsonb not null default '[]'::jsonb,
  next_id integer not null default 100,
  paid_tier jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_plans enable row level security;

grant select, insert, update, delete on table public.user_plans to authenticated;
grant select on table public.user_plans to service_role;

drop policy if exists "Users read own plan" on public.user_plans;
create policy "Users read own plan"
  on public.user_plans for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users insert own plan" on public.user_plans;
create policy "Users insert own plan"
  on public.user_plans for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own plan" on public.user_plans;
create policy "Users update own plan"
  on public.user_plans for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own plan" on public.user_plans;
create policy "Users delete own plan"
  on public.user_plans for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(trim(name)) between 1 and 40),
  role text not null default '' check (char_length(role) <= 40),
  rating smallint not null default 5 check (rating between 1 and 5),
  body text not null check (char_length(trim(body)) between 1 and 240),
  created_at timestamptz not null default now()
);

create index if not exists reviews_created_at_idx on public.reviews (created_at desc);

alter table public.reviews enable row level security;

grant select, insert on table public.reviews to anon, authenticated;
grant delete on table public.reviews to authenticated;
grant select on table public.reviews to service_role;

drop policy if exists "Anyone can read reviews" on public.reviews;
create policy "Anyone can read reviews"
  on public.reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can post reviews" on public.reviews;
create policy "Anyone can post reviews"
  on public.reviews for insert
  to anon, authenticated
  with check (user_id is null or (select auth.uid()) = user_id);

drop policy if exists "Users delete own reviews" on public.reviews;
create policy "Users delete own reviews"
  on public.reviews for delete
  to authenticated
  using ((select auth.uid()) = user_id);
