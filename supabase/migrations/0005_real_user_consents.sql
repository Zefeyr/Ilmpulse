-- Migration: 0005_real_user_consents
-- Run in Supabase SQL editor (or supabase db push).
--
-- Hackathon T&Cs Section 16.1: before a Real User uses the Build, the team
-- must record their agreement (including consent to screenshots/recordings
-- and to appearing in the demo). This table stores that consent as first-
-- party evidence the organiser can be shown on request (Sections 16.1-16.3,
-- 8.1-8.2). One consent per Real User per recording user; re-consenting
-- updates the timestamp.

create table if not exists public.real_user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  real_user_name text not null,
  real_user_email text,
  relationship text not null default 'Real User',
  agreed_to_recording boolean not null default false,
  agreed_to_demo boolean not null default false,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, real_user_email)
);

alter table public.real_user_consents enable row level security;

create policy "Users manage own real_user_consents"
  on public.real_user_consents
  for all
  using (auth.uid () = user_id)
  with check (auth.uid () = user_id);

create index if not exists real_user_consents_user_id_idx
  on public.real_user_consents (user_id);
