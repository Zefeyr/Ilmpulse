// Feed (Tech Radar) queries. Mock-backed until the ingest pipeline lands.

import { MOCK_FEED_ITEMS } from "@/lib/mocks/data";
import type { FeedItem } from "@/lib/types";

export async function getFeedItems(): Promise<FeedItem[]> {
  "use cache";
  return MOCK_FEED_ITEMS.map((item) => ({
    ...item,
    // Computed server-side so client components never call Date.now()
    // (forbidden during prerendering under Cache Components).
    publishedLabel: formatRelativeTime(item.publishedAt),
  }));
}

/** Sidebar digest counts — mock until ingest exposes aggregates. */
export async function getDigestStats(): Promise<{
  papers: number;
  repos: number;
}> {
  return { papers: 18, repos: 12 };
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
