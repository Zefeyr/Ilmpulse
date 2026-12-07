// Daily ingestion endpoint. Vercel Cron calls it with GET (see vercel.json);
// manual runs may use POST. Auth: Authorization: Bearer CRON_SECRET.
//
// Flow: fetch sources in parallel -> normalize -> summarize (bounded) ->
// upsert into feed_items. Per-item failures are logged and skipped; the run
// only 500s if persistence itself failed.

import { NextResponse } from "next/server";

import { fetchArxiv } from "@/lib/ingest/sources/arxiv";
import { fetchGitHub } from "@/lib/ingest/sources/github";
import { fetchHackerNews } from "@/lib/ingest/sources/hn";
import { fetchHuggingFace } from "@/lib/ingest/sources/huggingface";
import { upsertItems } from "@/lib/ingest/persist";
import { summarizeItem, SUMMARY_MODEL, SUMMARY_VERSION } from "@/lib/ingest/summarize";
import type { RawItem } from "@/lib/ingest/types";

// Daily intake is ~20-30 fresh items; a budget of 40 clears the day's intake
// plus backlog rows whose summaries failed earlier, within a 60s function
// timeout (sequential calls, ~1s each, capped by maxDuration).
const MAX_SUMMARIES_PER_RUN = 40;

// Request handlers are always dynamic under Cache Components; only the
// per-function timeout is configurable here.
export const maxDuration = 60;

function authorize(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}

async function handle(req: Request) {
  if (!authorize(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  const [arxiv, github, hn, hf] = await Promise.all([
    fetchArxiv(),
    fetchGitHub(),
    fetchHackerNews(),
    fetchHuggingFace(),
  ]);
  const sourceErrors = [
    ...arxiv.errors,
    ...github.errors,
    ...hn.errors,
    ...hf.errors,
  ];
  const raw: RawItem[] = dedupe([
    ...arxiv.items,
    ...hf.items,
    ...github.items,
    ...hn.items,
  ]);

  let summarized = 0;
  let summarizeFailed = 0;
  const enriched = raw.map((item) => ({ ...item }));

  if (process.env.ILMU_API_KEY) {
    // The title carries the topical signal for link posts (HN stories are
    // "123 points, 45 comments" with no text), so gate on title + content
    // together — gating on content alone skipped most news items.
    const pending = enriched
      .filter(
        (i) =>
          i.title.trim().length > 10 &&
          (i.content.trim().length > 40 || i.title.trim().length > 60),
      )
      .slice(0, MAX_SUMMARIES_PER_RUN);
    // Sequential: keeps the model call budget deterministic and avoids
    // tripping account rate limits.
    for (const item of pending) {
      const summary = await summarizeItem(item);
      if (summary) {
        item.domains = summary.domains.length ? summary.domains : item.domains;
        item.tags = summary.tags.length ? summary.tags : item.tags;
        (item as RawItem & {
          summary?: { problem: string; innovation: string; outcome: string };
          checklist?: string[];
          aiScore?: number;
        }).summary = {
          problem: summary.problem,
          innovation: summary.innovation,
          outcome: summary.outcome,
        };
        (item as RawItem & { checklist?: string[] }).checklist =
          summary.checklistSteps;
        (item as RawItem & { aiScore?: number }).aiScore = summary.aiScore;
        summarized++;
      } else {
        summarizeFailed++;
      }
    }
  }

  let upsert;
  try {
    upsert = await upsertItems(enriched);
  } catch (err) {
    console.error("[ingest] persistence failed:", err);
    return NextResponse.json(
      { error: "persistence failed", sourceErrors },
      { status: 500 },
    );
  }

  const body = {
    fetched: raw.length,
    ...upsert,
    summarized,
    summarizeFailed,
    summarizer: process.env.ILMU_API_KEY ? SUMMARY_MODEL : "disabled",
    summaryVersion: SUMMARY_VERSION,
    sourceErrors,
    durationMs: Date.now() - startedAt,
  };
  console.log("[ingest]", JSON.stringify(body));
  return NextResponse.json(body);
}

function dedupe(items: RawItem[]): RawItem[] {
  const seen = new Set<string>();
  const titles = new Set<string>();
  let crossSourceDrops = 0;
  const kept = items.filter((i) => {
    const key = `${i.source}::${i.externalId}`;
    if (seen.has(key)) return false;
    // Cross-source dedupe: the same paper/tool surfaces on arXiv, HF Daily
    // Papers, and HN. Keep the first occurrence (earlier sources win) and
    // drop normalized-title matches.
    const title = normalizeTitle(i.title);
    if (title.length > 20 && titles.has(title)) {
      crossSourceDrops++;
      return false;
    }
    seen.add(key);
    if (title.length > 20) titles.add(title);
    return true;
  });
  if (crossSourceDrops > 0) {
    console.log(`[ingest] dropped ${crossSourceDrops} cross-source duplicates`);
  }
  return kept;
}

/** Case/punctuation-insensitive title key for duplicate detection. */
function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
