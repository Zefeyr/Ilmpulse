// Upserts normalized raw items (and any AI summaries) into feed_items via
// the service-role client. Server-only — never import from client components.

import { createAdminClient } from "@/lib/supabase/admin";
import type { RawItem } from "@/lib/ingest/types";
import { SUMMARY_MODEL, SUMMARY_VERSION } from "@/lib/ingest/summarize";

export interface UpsertStats {
  inserted: number;
  updated: number;
}

export type PersistItem = RawItem & {
  summary?: { problem: string; innovation: string; outcome: string };
  checklist?: string[];
  aiScore?: number;
};

export async function upsertItems(items: PersistItem[]): Promise<UpsertStats> {
  if (items.length === 0) return { inserted: 0, updated: 0 };

  const supabase = createAdminClient();

  // Find which external ids already exist so we can report inserted vs
  // updated, compute truthful star velocity from the prior snapshot, and —
  // critically — carry forward the prior AI summary when this run didn't
  // produce a new one. The fetch window overlaps heavily between runs and
  // the summarize budget covers only part of it; writing null over a summary
  // a previous run already paid for would destroy it.
  const { data: existing, error: existErr } = await supabase
    .from("feed_items")
    .select(
      "source, external_id, stars, summary_bullets, checklist_steps, summarized_at, summary_model, summary_version, ai_score",
    )
    .in("source", [...new Set(items.map((i) => i.source))]);

  if (existErr) throw new Error(`feed_items lookup failed: ${existErr.message}`);

  const keyOf = (source: string, externalId: string) =>
    `${source}::${externalId}`;
  interface PriorSummary {
    stars: number;
    summary_bullets: {
      problem: string | null;
      innovation: string | null;
      outcome: string | null;
      results: string | null;
    } | null;
    checklist_steps: string[] | null;
    summarized_at: string | null;
    summary_model: string | null;
    summary_version: number | null;
    ai_score: number | null;
  }
  const prior = new Map<string, PriorSummary>();
  for (const row of existing ?? []) {
    prior.set(keyOf(row.source, row.external_id), {
      stars: row.stars ?? 0,
      summary_bullets: row.summary_bullets ?? null,
      checklist_steps: row.checklist_steps ?? null,
      summarized_at: row.summarized_at ?? null,
      summary_model: row.summary_model ?? null,
      summary_version: row.summary_version ?? null,
      ai_score: row.ai_score ?? null,
    });
  }

  const now = new Date().toISOString();
  const rows = items.map((item) => {
    const prev = prior.get(keyOf(item.source, item.externalId));
    const prevStars = prev?.stars;
    // Re-summarized this run → fresh values. Otherwise keep whatever the
    // previous run stored (summary, checklist, score, and their markers) so
    // overlapping fetches never erase existing AI work.
    const keepPrev = !item.summary && prev?.summarized_at != null;
    const summaryBullets = item.summary ?? (keepPrev ? prev!.summary_bullets : null);
    const checklist = item.checklist ?? (keepPrev ? prev!.checklist_steps : null);
    const summarizedAt = item.summary ? now : keepPrev ? prev!.summarized_at : null;
    const summaryModel = item.summary
      ? SUMMARY_MODEL
      : keepPrev
        ? prev!.summary_model
        : null;
    const summaryVersion = item.summary
      ? SUMMARY_VERSION
      : keepPrev
        ? prev!.summary_version
        : null;
    const aiScore = item.summary
      ? (item.aiScore ?? null)
      : keepPrev
        ? prev!.ai_score
        : null;
    return {
      source: item.source,
      external_id: item.externalId,
      title: item.title,
      url: item.url,
      kind: item.kind,
      domains: item.domains,
      tags: item.tags,
      published_at: item.publishedAt,
      stars: item.stars ?? null,
      language: item.language ?? null,
      star_velocity: velocity(item, prevStars),
      // Source description (e.g. GitHub repo "about" text) — the card's
      // short description when no AI summary exists yet.
      summary: item.content ?? null,
      summary_bullets: summaryBullets,
      checklist_steps: checklist,
      // Summarization markers: fresh when re-summarized, preserved when the
      // prior row already had a summary, null only for genuinely new items
      // the budget didn't reach (a later run retries them).
      summarized_at: summarizedAt,
      summary_model: summaryModel,
      summary_version: summaryVersion,
      ai_score: aiScore,
    };
  });

  const { data, error } = await supabase
    .from("feed_items")
    .upsert(rows, { onConflict: "source, external_id" })
    .select("source, external_id");

  if (error) throw new Error(`feed_items upsert failed: ${error.message}`);

  const inserted = (data ?? []).filter(
    (r) => !prior.has(keyOf(r.source, r.external_id)),
  ).length;
  return { inserted, updated: (data ?? []).length - inserted };
}

/** Truthful "+N stars this week" only when two snapshots exist. */
function velocity(item: RawItem, prevStars?: number): string | null {
  if (item.source !== "github" || item.stars == null || prevStars == null) {
    return null;
  }
  const delta = item.stars - prevStars;
  if (delta <= 0) return null;
  const k = delta >= 1000 ? `+${(delta / 1000).toFixed(1)}k` : `+${delta}`;
  return `${k} stars this week`;
}
