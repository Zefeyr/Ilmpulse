# ILMPulse

A centralized platform that aggregates trending tech developments — arXiv papers, GitHub projects, and Hacker News stories — summarizes them into digestible insights with AI, and converts those discoveries into personalized, trackable learning roadmaps with AI-suggested study sources.

Built for the ILMUcode Hackathon with [ILMUcode](https://ilmu.ai) powering the AI pipeline.

## How it works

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

- **Daily ingestion** — `vercel.json` schedules `/api/cron/ingest` (bearer-token protected) to fetch fresh items from each source, summarize them with `ilmu-mini-v3.3` (JSON mode, strict validation), and upsert into Supabase keyed on `(source, external_id)`. Summaries are cached in the database — feed pages never call the model, so reads are instant.
- **Tech Radar** — domain-filtered feed cards with 3-bullet AI summaries (problem / innovation / outcome), GitHub star metrics, and architecture flow breakdowns.
- **Personal Learning Hub** — a Kanban board (To Learn / In Progress / Mastered) where any topic or saved feed item becomes a 4–5 step AI-generated learning roadmap with suggested study sources (docs, videos, courses); each plan opens as a roadmap dialog where steps can be toggled, renamed, and adjusted via an "Adjust with AI" chat.
- **Security** — Supabase Auth + Row-Level Security isolates every user's plans and tasks; only the service-role backend writes public feed data; no arbitrary URL fetching in the pipeline.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS + shadcn/ui + lucide-react |
| Database & Auth | Supabase (PostgreSQL, SSR auth, RLS) |
| AI | ILMU API (`ilmu-mini-v3.3`, OpenAI-compatible) |
| Sources | arXiv API · GitHub REST Search · Hacker News API |
| Ingestion | Vercel Cron |
| Hosting | Vercel |

## Project structure

```
app/api/cron/ingest/route.ts     # daily ingestion endpoint (cron)
app/api/generate-checklist/      # AI learning-roadmap endpoint (steps + sources)
app/api/roadmap-chat/            # AI chat to adjust an existing roadmap
lib/ingest/sources/              # arxiv.ts · github.ts · hn.ts adapters
lib/ingest/summarize.ts          # ILMU summarizer + output validation
lib/ingest/persist.ts            # upserts + star-velocity deltas
lib/queries/                     # feed & plan reads (UI data layer)
lib/supabase/                    # SSR / admin clients + base schema
supabase/migrations/             # SQL migrations
components/radar/ · learn/       # Tech Radar & Learning Hub UI
```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Public anon key (RLS-protected reads) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only writes for the ingestion pipeline |
| `ILMU_API_KEY` | yes | ILMU API key for summaries, roadmaps & chat |
| `CRON_SECRET` | yes | Bearer token guarding `/api/cron/ingest` |
| `GITHUB_TOKEN` | optional | Raises GitHub Search rate limit to 5,000 req/h |

See `.env.example` for the template. Never commit real values.

## Running locally

```bash
npm install
npm run dev
```

Then apply `supabase/migrations/0002_ingest_columns.sql` to your Supabase project and fill in `.env.local`.

To preview what the ingestion pipeline fetches (no database or API key needed):

```bash
npx tsx scripts/demo-adapters.mts
```

To trigger a manual ingest run:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/ingest
```

To re-classify domains on feed rows the ingest budget never revisits (after a
taxonomy change; needs the Supabase env vars from `.env.local` in the shell):

```bash
env $(grep -v '^#' .env.local | xargs) npx tsx scripts/backfill-domains.mts
```

## Team

Built during Build Week (1–8 December 2026) by the ILMPulse team — infra/auth, AI & data ingestion, Tech Radar frontend, and Learning Hub frontend & real-user validation.

## License

For hackathon demonstration purposes.
