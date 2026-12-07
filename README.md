# ILMPulse

**Stop drowning in tech news. Start learning what matters.**

Ilmpulse is a centralized platform for tech enthusiasts: it aggregates trending
tech developments — arXiv papers, GitHub projects, and Hacker News stories —
distills them into digestible AI summaries, and converts any discovery into a
personalized, trackable learning roadmap with AI-suggested study sources.

**🔗 Live app: [https://ilmpulse.vercel.app](https://ilmpulse.vercel.app)**

Built for the [ILMUcode: Jom Bina Hackathon](https://hackathon.ilmu.ai) with
[ILMUcode](https://ilmu.ai) powering the AI pipeline.

---

## ✨ What it does

| | |
|---|---|
| **🛰️ Tech Radar** | One feed for everything trending — papers, repos, and news, each with a 3-bullet AI summary (problem / innovation / outcome), domain filters across 10 categories, a click-to-filter distribution bar, star-velocity signals, and live web search merged into results. |
| **🧠 Learning Hub** | Turn any saved signal into a 4–5 step AI-generated roadmap — with suggested study sources (docs, videos, courses, articles) per step — tracked on a Kanban board (To Learn / In Progress). |
| **💬 Adjust with AI** | Chat with the AI *after* generation: "make it shorter and add a project at the end" — the roadmap regenerates and keeps your completed steps. |
| **📊 Progress that matters** | Learning streaks, weekly completion, topics mastered, and an Archive that becomes your learning history. |
| **🔐 Privacy by design** | Supabase Auth + Row-Level Security: every user sees only their own data. PDPA consent at sign-up, Real-User consent records, and self-service account deletion built in. |

## 🖼️ Preview

### Dashboard — your week at a glance
Streak, weekly completion, today's new signals, and the editorial Top Weekly
News carousel (AI-ranked, auto-advancing, reduced-motion aware).

![Dashboard](docs/screenshots/dashboard.png)

### Tech Radar — everything trending, one place
Category tabs (News / Articles / Repos), 10-domain filters with counts, the
domain distribution strip, and cards with AI summaries + star velocity.

![Tech Radar](docs/screenshots/tech-radar.png)

### Learning Hub — from signal to mastery
Kanban board, AI roadmaps with sources, chat adjustment, archive. Mastered
plans move off the board into your archive.

![Learning Hub](docs/screenshots/learning-hub.png)

## ⚙️ How it works

```
arXiv API ─┐
GitHub API ─┼─► normalize ─► ILMU summarize ─► upsert ─► Tech Radar (cached reads)
HN API ────┘              (ilmu-mini-v3.3)   (Supabase)
                                                    │
                                    "Generate Personal Learning Plan"
                                                    ▼
                        AI roadmap + study sources ─► Personal Learning Hub (Kanban)
                                                    │
                                    "Adjust with AI" (chat) ─► updated roadmap
```

- **Daily ingestion** — `vercel.json` schedules `/api/cron/ingest`
  (bearer-token protected) to fetch fresh items from each source, summarize
  them with `ilmu-mini-v3.3` (JSON mode, strict schema validation), and upsert
  into Supabase keyed on `(source, external_id)`. Summaries are cached in the
  database — feed pages never call the model, so reads are instant.
- **Domain classification** — every item is classified per-item into a shared
  10-domain taxonomy (`lib/types.ts` `DOMAINS`): keyword classification at
  ingest with AI-override, one source of truth for the filter pills, the
  summarizer allow-list, and all adapter maps (typed as `Domain`, so a typo is
  a compile error).
- **Roadmap generation** — `POST /api/generate-checklist` returns steps with
  validated study resources (http(s)-only URLs, typed, labeled); persisted in
  `checklist_tasks.resources` (jsonb). `POST /api/roadmap-chat` adjusts an
  existing roadmap, preserving `is_completed` for unchanged step titles.
- **Performance** — route-group `loading.tsx` + partial prefetching (prefetched
  navigations in production), a single `cache()`-wrapped auth call per render
  (was 4+ duplicates), and no cache invalidation on optimistic UI toggles.
- **Security & privacy** — Supabase Auth + Row-Level Security isolates every
  user's plans, tasks, saves, and consent records; only the service-role
  backend writes public feed data; no arbitrary URL fetching in the pipeline;
  secrets never leave server env vars.

## 🧱 Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript + React 19 |
| UI | Tailwind CSS + shadcn/ui + lucide-react |
| Database & Auth | Supabase (PostgreSQL, SSR auth, Row-Level Security) |
| AI | ILMU API (`ilmu-mini-v3.3`, OpenAI-compatible) |
| Sources | arXiv API · GitHub REST Search · Hacker News API |
| Ingestion | Vercel Cron (daily, bearer-token protected) |
| Hosting | Vercel |

## 🗂️ Project structure

```
app/api/cron/ingest/route.ts     # daily ingestion endpoint (cron)
app/api/generate-checklist/      # AI learning-roadmap endpoint (steps + sources)
app/api/roadmap-chat/            # AI chat to adjust an existing roadmap
app/actions/                     # server actions (plans, saved-items, consent, profile)
lib/ingest/sources/              # arxiv.ts · github.ts · hn.ts adapters
lib/ingest/classify.ts           # per-item domain classifier
lib/ingest/summarize.ts          # ILMU summarizer + output validation
lib/ingest/persist.ts            # upserts + star-velocity deltas
lib/queries/                     # feed & plan reads (UI data layer)
lib/supabase/                    # SSR / admin clients + base schema
supabase/migrations/             # SQL migrations (0002–0005)
components/radar/ · learn/       # Tech Radar & Learning Hub UI
components/dashboard/            # stat tiles, weekly news, shared components
scripts/                         # demo adapters, domain backfill, classifier check
```

## 🚀 Getting started

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project
- An [ILMU](https://ilmu.ai) API key

### 1. Install & configure

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Public anon key (RLS-protected reads) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only writes for the ingestion pipeline |
| `ILMU_API_KEY` | yes | ILMU API key for summaries, roadmaps & chat |
| `CRON_SECRET` | yes | Bearer token guarding `/api/cron/ingest` |
| `GITHUB_TOKEN` | optional | Raises GitHub Search rate limit to 5,000 req/h |

### 2. Apply database migrations

In the Supabase SQL Editor, run — in order:

```
supabase/migrations/0002_ingest_columns.sql     # ingest columns, saved_items, status
supabase/migrations/0003_task_completed_at.sql  # task completion timestamps
supabase/migrations/0004_task_resources.sql     # roadmap study sources (jsonb)
supabase/migrations/0005_real_user_consents.sql # real-user consent evidence
```

(`lib/supabase/schema.sql` mirrors the full schema if you prefer one file.)

### 3. Use it

Open http://localhost:3000, sign up, and:

- **Browse the Tech Radar** — filter by category and domain, open a card for
  the AI breakdown, save what interests you.
- **Generate a plan** — Learning Hub → "Generate Personal Learning Plan", or
  start a suggested plan from the Resource Vault.
- **Trigger the pipeline manually** (so the radar has content right away):

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/ingest
```

### Handy scripts

```bash
# Preview what the ingestion pipeline fetches (no database or API key needed)
npx tsx scripts/demo-adapters.mts

# Verify the domain classifier spreads sample titles across domains
npx tsx scripts/check-classifier.mts

# Re-classify domains on feed rows the ingest budget never revisits
# (needs the Supabase env vars from .env.local in the shell)
env $(grep -v '^#' .env.local | xargs) npx tsx scripts/backfill-domains.mts
```

### Deploy

The project deploys to Vercel as-is (`vercel.json` includes the daily ingest
cron). Add the environment variables above in Vercel → Settings → Environment
Variables, and add your deployed domain to Supabase → Authentication → URL
Configuration → Redirect URLs.

## 🛡️ Privacy & compliance (PDPA)

Ilmpulse was built with Malaysia's Personal Data Protection Act 2010 in mind:

- **Minimal collection** — only email (auth) and user-created learning data.
  No analytics, tracking, or third-party ad scripts.
- **Consent at sign-up** — a mandatory PDPA notice checkbox gates registration,
  with the consent timestamp recorded and shown in Settings.
- **Real-User consent records** — the Real User's agreement (use, screenshots,
  demo material) is recorded per person in `real_user_consents` before they use
  the app, as evidence on request.
- **Right to erasure** — self-service account deletion wipes all user data
  (plans, tasks, saves, consent records) and the auth account, immediately.
- **Data isolation** — Row-Level Security on every user-owned table; feed data
  is AI-generated public content, not user data.

## 👥 Team

Built during Build Week (1–8 December 2026) by the ILMPulse team — infra/auth,
AI & data ingestion, Tech Radar frontend, and Learning Hub frontend &
real-user validation.

## 📄 License

For hackathon demonstration purposes.
