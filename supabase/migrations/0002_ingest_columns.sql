-- Migration: AI & data ingestion support (Member 2).
-- Extends feed_items to match lib/types.ts (FeedItem), adds plan status fields.
-- Run in Supabase SQL editor (or supabase db push) before deploying ingest.

alter table public.feed_items
  add column if not exists kind text
    check (kind in ('paper', 'repo', 'architecture')),
  add column if not exists summary_bullets jsonb,
  add column if not exists checklist_steps jsonb,
  add column if not exists domains text[] default '{}',
  add column if not exists tags text[] default '{}', -- ensure exists on older tables
  add column if not exists stars int,
  add column if not exists star_velocity text,
  add column if not exists language text,
  add column if not exists flow_nodes text[],
  add column if not exists trade_off text,
  add column if not exists summarized_at timestamptz,
  add column if not exists summary_model text,
  add column if not exists summary_version int,
  add column if not exists ai_score int
    check (ai_score between 1 and 10);

alter table public.learning_plans
  add column if not exists status text
    not null default 'to_learn'
    check (status in ('to_learn', 'in_progress', 'mastered')),
  add column if not exists is_focus boolean not null default false,
  add column if not exists notes text;

create index if not exists feed_items_published_at_idx
  on public.feed_items (published_at desc);

create index if not exists feed_items_domains_idx
  on public.feed_items using gin (domains);

-- Learning plans: efficient per-user board + dashboard stat queries.
create index if not exists learning_plans_user_id_idx
  on public.learning_plans (user_id, status);

-- 4. Saved items ("Save News" bookmarks / Resource Vault, private per user).
create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feed_item_id uuid not null references public.feed_items(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, feed_item_id)
);

alter table public.saved_items enable row level security;

create policy "Users manage own saved_items"
  on public.saved_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists saved_items_user_id_idx
  on public.saved_items (user_id, created_at desc);
