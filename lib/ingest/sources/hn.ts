// Hacker News adapter — official Firebase API (https://github.com/HackerNews/API).
// NOTE: the API returns title/url/score/comments only — never the full linked
// article. We summarize from title + metadata; no arbitrary URL fetching.

import type { RawItem, SourceResult } from "@/lib/ingest/types";
import { classifyDomains } from "@/lib/ingest/classify";

const BASE = "https://hacker-news.firebaseio.com/v0";
const MAX_STORIES = 30;
const KEEP_ITEMS = 10;
const FETCH_TIMEOUT_MS = 10_000;

interface HnItem {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  descendants?: number;
  time?: number;
  text?: string;
  type?: string;
}

export async function fetchHackerNews(): Promise<SourceResult> {
  const errors: string[] = [];
  try {
    const res = await fetch(`${BASE}/topstories.json`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { items: [], errors: [`hn: HTTP ${res.status}`] };
    const ids = (await res.json()) as number[];

    const cutoff = Date.now() / 1000 - 3 * 86400; // last 3 days
    const batch = ids.slice(0, MAX_STORIES);
    const items = await Promise.all(batch.map((id) => fetchItem(id)));

    const selected = items
      .filter((i): i is HnItem => i !== null && i.type === "story")
      .filter((i) => (i.time ?? 0) >= cutoff)
      // Community-quality gate: a 3-day story needs real traction to be
      // worth a feed slot.
      .filter((i) => (i.score ?? 0) >= 100)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, KEEP_ITEMS)
      .map(toRawItem);
    return { items: selected, errors };
  } catch (err) {
    errors.push(`hn: ${err instanceof Error ? err.message : String(err)}`);
    return { items: [], errors };
  }
}

async function fetchItem(id: number): Promise<HnItem | null> {
  try {
    const res = await fetch(`${BASE}/item/${id}.json`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as HnItem;
  } catch {
    return null;
  }
}

function toRawItem(i: HnItem): RawItem {
  const text = i.text ? stripHtml(i.text) : "";
  return {
    externalId: String(i.id),
    source: "hackernews",
    kind: "architecture",
    title: i.title ?? `HN story ${i.id}`,
    url: i.url ?? `https://news.ycombinator.com/item?id=${i.id}`,
    content: [
      text,
      `Hacker News discussion: ${i.score ?? 0} points, ${i.descendants ?? 0} comments.`,
    ]
      .filter(Boolean)
      .join(" "),
    tags: ["hackernews"],
    // Per-item keyword classification from title + self-post text; the AI
    // summarizer overrides when it produces a valid classification.
    domains: classifyDomains(i.title ?? "", text),
    publishedAt: new Date((i.time ?? Date.now() / 1000) * 1000).toISOString(),
  };
  // host retained in scope for future source labeling
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
