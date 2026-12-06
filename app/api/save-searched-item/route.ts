// Promotes an ephemeral search result into the persistent feed.
// POST /api/save-searched-item { item: SearchResultItem }
//
// Requires a signed-in user. The item is upserted on (source, external_id)
// via the same path as the cron ingest, so re-saving or later cron runs
// dedupe cleanly. Saved by the promoting user; optionally kick off a lazy
// AI summary when ILMU_API_KEY is configured (best-effort, non-blocking
// failure: the row persists with summarized_at NULL and a later run retries).

import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { upsertItems } from "@/lib/ingest/persist";
import { summarizeItem } from "@/lib/ingest/summarize";
import type { RawItem } from "@/lib/ingest/types";

export const maxDuration = 30;

const SOURCES = new Set(["arxiv", "github", "hackernews"]);

interface IncomingItem {
  source?: string;
  externalId?: string;
  title?: string;
  url?: string;
  content?: string;
  domains?: string[];
  tags?: string[];
  publishedAt?: string;
  stars?: number;
  language?: string;
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  let body: { item?: IncomingItem };
  try {
    body = (await req.json()) as { item?: IncomingItem };
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const incoming = body.item;
  if (
    !incoming ||
    !incoming.source ||
    !SOURCES.has(incoming.source) ||
    !incoming.externalId ||
    !incoming.title ||
    !incoming.url ||
    !/^https?:\/\//.test(incoming.url)
  ) {
    return NextResponse.json({ error: "invalid item payload" }, { status: 400 });
  }

  const raw: RawItem = {
    source: incoming.source as RawItem["source"],
    externalId: String(incoming.externalId).slice(0, 300),
    kind: incoming.source === "arxiv" ? "paper" : incoming.source === "github" ? "repo" : "architecture",
    title: String(incoming.title).slice(0, 300),
    url: incoming.url,
    content: String(incoming.content ?? "").slice(0, 8000),
    tags: (incoming.tags ?? []).filter((t) => typeof t === "string").slice(0, 4),
    domains: (incoming.domains ?? []).filter((d) => typeof d === "string").slice(0, 2),
    publishedAt: incoming.publishedAt ?? new Date().toISOString(),
    stars: typeof incoming.stars === "number" ? incoming.stars : undefined,
    language: typeof incoming.language === "string" ? incoming.language : undefined,
  };

  // Lazy summary: only when the key exists and the item carries enough text.
  let summarized = false;
  if (process.env.ILMU_API_KEY && raw.content.length > 40) {
    const summary = await summarizeItem(raw);
    if (summary) {
      raw.domains = summary.domains.length ? summary.domains : raw.domains;
      raw.tags = summary.tags.length ? summary.tags : raw.tags;
      Object.assign(raw, {
        summary: {
          problem: summary.problem,
          innovation: summary.innovation,
          outcome: summary.outcome,
        },
        checklist: summary.checklistSteps,
      });
      summarized = true;
    }
  }

  let stats;
  let savedId: string | undefined;
  try {
    stats = await upsertItems([raw]);
    // Resolve the promoted row's stable id so the client can bookmark it
    // through the regular saved-items path.
    const admin = createAdminClient();
    const { data: row } = await admin
      .from("feed_items")
      .select("id")
      .eq("source", raw.source)
      .eq("external_id", raw.externalId)
      .single();
    savedId = row?.id;
  } catch (err) {
    console.error("[save-searched-item] persistence failed:", err);
    return NextResponse.json({ error: "persistence failed" }, { status: 500 });
  }

  return NextResponse.json({ saved: true, summarized, id: savedId, ...stats });
}
