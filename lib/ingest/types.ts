// Normalized raw item shape produced by every source adapter. Ingest writes
// these to feed_items; the AI summarizer enriches them later.

import type { FeedItemKind } from "@/lib/types";

export interface RawItem {
  /** Stable dedupe key per source, e.g. arXiv id "2501.12948" or "owner/repo". */
  externalId: string;
  source: "arxiv" | "github" | "hackernews";
  kind: FeedItemKind;
  title: string;
  url: string;
  /** Abstract / README snippet / HN story text — summarizer input, stored as data only. */
  content: string;
  tags: string[];
  domains: string[];
  publishedAt: string; // ISO
  /** GitHub-only metrics. */
  stars?: number;
  language?: string;
}

export interface SourceResult {
  items: RawItem[];
  errors: string[];
}
