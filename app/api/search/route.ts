// User-triggered keyword search across the public source APIs.
// GET /api/search?q=<query>
// Requires a signed-in user (prevents this server being used as an open
// proxy). Results are ephemeral JSON — never written to feed_items; a
// searched item only enters the feed when the user saves it, which reuses
// the ingest upsert path and can trigger a lazy summary.

import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { searchArxiv, searchGitHub, searchHackerNews } from "@/lib/ingest/sources/search";
import type { RawItem } from "@/lib/ingest/types";

export const maxDuration = 30;

const MAX_QUERY_LENGTH = 120;
const MAX_PER_SOURCE = 10;

export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ error: "query too short" }, { status: 400 });
  }
  const query = q.slice(0, MAX_QUERY_LENGTH);

  const startedAt = Date.now();
  const [arxiv, github, hn] = await Promise.all([
    searchArxiv(query),
    searchGitHub(query),
    searchHackerNews(query),
  ]);

  const errors = [...arxiv.errors, ...github.errors, ...hn.errors];
  const items = dedupe([
    ...arxiv.items.slice(0, MAX_PER_SOURCE),
    ...github.items.slice(0, MAX_PER_SOURCE),
    ...hn.items.slice(0, MAX_PER_SOURCE),
  ]);

  return NextResponse.json({
    query,
    total: items.length,
    items,
    errors,
    durationMs: Date.now() - startedAt,
  });
}

/** Same normalized-title cross-source dedupe as the ingest route. */
function dedupe(items: RawItem[]): RawItem[] {
  const seen = new Set<string>();
  const titles = new Set<string>();
  return items.filter((i) => {
    const key = `${i.source}::${i.externalId}`;
    if (seen.has(key)) return false;
    const title = i.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
    if (title.length > 20 && titles.has(title)) return false;
    seen.add(key);
    if (title.length > 20) titles.add(title);
    return true;
  });
}
