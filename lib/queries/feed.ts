// Feed (Tech Radar) queries backed by live Supabase data. An empty table or
// unconfigured Supabase resolves to an empty feed — the UI shows honest
// empty states, never fabricated data.

import { createClient } from "@supabase/supabase-js";

import type { FeedItem, FeedItemKind, FeedSource } from "@/lib/types";

const SOURCES: FeedSource[] = ["arxiv", "github", "hackernews"];
const KINDS: FeedItemKind[] = ["paper", "repo", "architecture"];

interface FeedRow {
  id: string;
  source: string;
  external_id: string;
  title: string;
  url: string;
  kind: string | null;
  summary: string | null;
  summary_bullets: {
    problem?: string;
    innovation?: string;
    outcome?: string;
    results?: string;
  } | null;
  domains: string[] | null;
  tags: string[] | null;
  published_at: string;
  stars: number | null;
  star_velocity: string | null;
  language: string | null;
  flow_nodes: string[] | null;
  trade_off: string | null;
  ai_score: number | null;
}

export async function getFeedItems(): Promise<FeedItem[]> {
  "use cache";

  const rows = await fetchFeedRows();

  return (rows ?? []).map((row) => ({
    id: row.id,
    source: SOURCES.includes(row.source as FeedSource)
      ? (row.source as FeedSource)
      : "hackernews",
    externalId: row.external_id,
    title: row.title,
    url: row.url,
    kind: KINDS.includes(row.kind as FeedItemKind)
      ? (row.kind as FeedItemKind)
      : "architecture",
    description: row.summary ?? undefined,
    summaryBullets: row.summary_bullets
      ? {
          problem: row.summary_bullets.problem ?? "",
          innovation: row.summary_bullets.innovation ?? "",
          results:
            row.summary_bullets.outcome ?? row.summary_bullets.results ?? "",
        }
      : null,
    domains: (row.domains ?? []) as FeedItem["domains"],
    tags: row.tags ?? [],
    publishedAt: row.published_at,
    publishedLabel: formatRelativeTime(row.published_at),
    starVelocity: row.star_velocity ?? undefined,
    starTotal: row.stars != null ? formatStars(row.stars) : undefined,
    language: row.language ?? undefined,
    flowNodes:
      row.flow_nodes && row.flow_nodes.length === 3
        ? [row.flow_nodes[0], row.flow_nodes[1], row.flow_nodes[2]]
        : undefined,
    tradeOff: row.trade_off ?? undefined,
    aiScore: row.ai_score ?? undefined,
  }));
}

/** Sidebar digest counts — real counts from the feed, zero when empty. */
export async function getDigestStats(): Promise<{
  papers: number;
  repos: number;
}> {
  const items = await getFeedItems();
  return {
    papers: items.filter((i) => i.kind === "paper").length,
    repos: items.filter((i) => i.kind === "repo").length,
  };
}

/** Items published within the last 24h — dashboard "new signals today". */
export async function getNewSignalsToday(): Promise<number> {
  "use cache";
  const items = await getFeedItems();
  const cutoff = Date.now() - 24 * 3600 * 1000;
  return items.filter((i) => new Date(i.publishedAt).getTime() >= cutoff)
    .length;
}

const WEEK_MS = 7 * 24 * 3600 * 1000;

/**
 * Dashboard "Top Weekly News": items published in the last 7 days ranked by
 * AI relevance. Backfilled with the most recent items when the week has
 * fewer than `count` (early days after a fresh ingest), so the carousel is
 * always full — cards still show their true publish dates.
 */
export async function getTopWeeklyNews(count = 4): Promise<FeedItem[]> {
  "use cache";
  const items = await getFeedItems();
  const now = Date.now();

  const weekly = items
    .filter((i) => now - new Date(i.publishedAt).getTime() <= WEEK_MS)
    .sort(
      (a, b) =>
        (b.aiScore ?? 0) - (a.aiScore ?? 0) ||
        (b.planAdds ?? 0) - (a.planAdds ?? 0),
    );

  if (weekly.length >= count) return weekly.slice(0, count);

  const picked = new Set(weekly.map((i) => i.id));
  const recent = items
    .filter((i) => !picked.has(i.id))
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime(),
    );
  return [...weekly, ...recent].slice(0, count);
}

/**
 * Live feed read. feed_items is public-read under RLS, so a cookie-less anon
 * client is safe; the query runs outside the cached function because the
 * Supabase client construction must not happen inside "use cache" scope.
 * Returns null when Supabase is unconfigured (e.g. CI build without env vars).
 */
async function fetchFeedRows(): Promise<FeedRow[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from("feed_items")
    .select("*")
    .order("published_at", { ascending: false })
    // Matches the daily intake window (~40/run, all summarized in-run) plus
    // a small tail so search/web-merge still has material to draw from.
    .limit(60);
  if (error) return null;
  return (data as FeedRow[]) ?? null;
}

function formatStars(stars: number): string {
  if (stars >= 1000) return `${(stars / 1000).toFixed(1)}k`;
  return String(stars);
}

function formatRelativeTime(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  const days = Math.floor(seconds / 86400);
  if (days < 1) return "today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "1 week ago";
  if (weeks < 5) return `${weeks} weeks ago`;
  const months = Math.floor(days / 30);
  if (months <= 1) return "1 month ago";
  return `${months} months ago`;
}
