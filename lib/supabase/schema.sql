-- 1. Public Tech Radar feed items (ingested by cron, readable by everyone)
create table public.feed_items (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('arxiv', 'github', 'hackernews')),
  external_id text not null,
  title text not null,
  url text not null,
  summary text,
  tags text[] default '{}',
  published_at timestamptz default now(),
  created_at timestamptz default now(),
  unique (source, external_id)
);

-- 2. Personal Learning Plans (private per user)
create table public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feed_item_id uuid references public.feed_items(id) on delete set null,
  topic text not null,
  goal text,
  created_at timestamptz default now()
);

-- 3. Checklist Tasks inside each Learning Plan (private per user)
create table public.checklist_tasks (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  notes text,
  is_completed boolean not null default false,
  position int not null default 0,
  completed_at timestamptz,
  resources jsonb, -- AI-suggested study sources: [{ label, url, type }]
  created_at timestamptz default now()
);

create index if not exists idx_checklist_tasks_user_completed_at
  on public.checklist_tasks (user_id, completed_at);

-- Enable Row-Level Security (RLS) on all tables
alter table public.feed_items enable row level security;
alter table public.learning_plans enable row level security;
alter table public.checklist_tasks enable row level security;

-- Policies for feed_items: anyone can read; only backend service/secret key writes
create policy "Public read access for feed_items"
  on public.feed_items for select
  using (true);

-- Policies for learning_plans: users can only CRUD their own plans
create policy "Users manage own learning_plans"
  on public.learning_plans for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policies for checklist_tasks: users can only CRUD their own tasks
create policy "Users manage own checklist_tasks"
  on public.checklist_tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
-- Real User consent evidence (Hackathon T&Cs Section 16.1-16.3): the team
-- records each Real User's agreement before they use the Build.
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
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
