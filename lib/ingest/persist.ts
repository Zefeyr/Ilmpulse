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
  // updated and compute truthful star velocity from the prior snapshot.
  const { data: existing, error: existErr } = await supabase
    .from("feed_items")
    .select("source, external_id, stars")
    .in("source", [...new Set(items.map((i) => i.source))]);

  if (existErr) throw new Error(`feed_items lookup failed: ${existErr.message}`);

  const keyOf = (source: string, externalId: string) =>
    `${source}::${externalId}`;
  const prior = new Map<string, number>();
  for (const row of existing ?? []) {
    prior.set(keyOf(row.source, row.external_id), row.stars ?? 0);
  }

  const now = new Date().toISOString();
  const rows = items.map((item) => {
    const prevStars = prior.get(keyOf(item.source, item.externalId));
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
      summary_bullets: item.summary ?? null,
      checklist_steps: item.checklist ?? null,
      // Mark summarization state only when a summary was actually produced;
      // failed items keep summarized_at NULL so a later run retries them.
      summarized_at: item.summary ? now : null,
      summary_model: item.summary ? SUMMARY_MODEL : null,
      summary_version: item.summary ? SUMMARY_VERSION : null,
      ai_score: item.summary ? (item.aiScore ?? null) : null,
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
