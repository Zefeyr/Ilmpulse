// One-off backfill: re-classify domains on existing feed_items rows.
// The next cron ingest re-classifies only rows it touches (fresh top items
// per source); this script fixes the backlog in place. Requires the Supabase
// env vars — run with them loaded:
//
//   env $(grep -v '^#' .env.local | xargs) npx tsx scripts/backfill-domains.mts

import { createAdminClient } from "../lib/supabase/admin";
import { classifyDomains } from "../lib/ingest/classify";
import type { Domain } from "../lib/types";

interface Row {
  id: string;
  source: string;
  title: string;
  tags: string[] | null;
  /** Rows the AI summarizer already classified keep their domains — they
      are never re-summarized, so overwriting them is permanent. */
  summarized_at: string | null;
}

// Stored rows lack the source-native metadata the adapters classify from
// (arXiv category, GitHub language), so map from the stored tags instead —
// same value set as the adapter topic maps.
function reclassify(row: Row): Domain[] | null {
  if (row.source === "hackernews") {
    return row.summarized_at ? null : classifyDomains(row.title);
  }
  const tags = row.tags ?? [];
  for (const t of tags) {
    if (/^(llm|ai|machine-learning|deep-learning|nlp|agents|cs\.AI|cs\.LG|cs\.CL)$/.test(t)) return ["LLMs"];
    if (/^(security|cryptography|pentesting|cs\.CR)$/.test(t)) return ["Cybersecurity"];
    if (/^(kubernetes|docker|devops|terraform)$/.test(t)) return ["DevOps"];
    if (/^(computer-vision|segmentation|cs\.CV)$/.test(t)) return ["Computer Vision"];
    if (/^(database|sqlite|postgresql|postgres|mysql|redis|cs\.DB)$/.test(t)) return ["Databases"];
    if (/^(data-engineering|data-pipeline|airflow|spark|kafka|cs\.IR)$/.test(t)) return ["Data Engineering"];
    if (/^(cli|tui|tooling|developer-tools|cs\.PL)$/.test(t)) return ["Tooling"];
    if (/^(privacy|gdpr)$/.test(t)) return ["Privacy & Regulation"];
    if (/^(embedded|hardware|firmware|raspberry-pi|arduino|driver|cs\.DC|cs\.AR|cs\.OS|cs\.RO)$/.test(t)) return ["Hardware & Systems"];
    if (/^(cs\.SE|cs\.HC|react|typescript|javascript|css)$/.test(t)) return ["Web Dev"];
  }
  return null; // keep stored domains — no signal to improve on
}

const supabase = createAdminClient();
const { data: rows, error } = await supabase
  .from("feed_items")
  .select("id, source, title, tags, summarized_at");
if (error) {
  console.error("fetch failed:", error.message);
  process.exit(1);
}

const updates: { id: string; domains: Domain[] }[] = [];
for (const row of (rows ?? []) as Row[]) {
  const domains = reclassify(row);
  if (domains) updates.push({ id: row.id, domains });
}

let changed = 0;
for (let i = 0; i < updates.length; i += 100) {
  const batch = updates.slice(i, i + 100);
  for (const { id, domains } of batch) {
    // upsert() replaces the whole row and nulls untouched columns; update()
    // writes only the domains column.
    const { error: updateErr } = await supabase
      .from("feed_items")
      .update({ domains })
      .eq("id", id);
    if (updateErr) {
      console.error(`update failed (${id}):`, updateErr.message);
      process.exit(1);
    }
    changed += 1;
  }
}

console.log(`backfill done: ${changed} of ${(rows ?? []).length} rows re-classified`);
