-- ============================================================================
-- Safecheck Supabase Database Schema
-- Run this SQL inside your Supabase Project -> SQL Editor -> New Query
-- ============================================================================

-- 1. Create the safecheck_profiles table to store user accounts, allergies, and check history
create table if not exists public.safecheck_profiles (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text not null,
  password_hash text,
  salt text,
  allergies jsonb not null default '[]'::jsonb,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Create the safecheck_sessions table for active login sessions
create table if not exists public.safecheck_sessions (
  token text primary key,
  user_id uuid not null references public.safecheck_profiles(id) on delete cascade,
  expires_at bigint not null,
  created_at timestamptz not null default now()
);

-- 3. Helpful index for fast email and session lookups
create index if not exists idx_safecheck_profiles_email on public.safecheck_profiles (email);
create index if not exists idx_safecheck_sessions_user_id on public.safecheck_sessions (user_id);

-- 4. Enable Row Level Security (RLS) with permissive policies for server API routes
alter table public.safecheck_profiles enable row level security;
alter table public.safecheck_sessions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'safecheck_profiles'
      and policyname = 'Allow server access to safecheck_profiles'
  ) then
    create policy "Allow server access to safecheck_profiles"
      on public.safecheck_profiles
      for all
      using (true)
      with check (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'safecheck_sessions'
      and policyname = 'Allow server access to safecheck_sessions'
  ) then
    create policy "Allow server access to safecheck_sessions"
      on public.safecheck_sessions
      for all
      using (true)
      with check (true);
  end if;
end
$$;
