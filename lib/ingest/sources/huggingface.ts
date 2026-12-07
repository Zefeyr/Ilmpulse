// Hugging Face Daily Papers adapter (https://huggingface.co/papers).
// Returns community-upvoted papers — a pre-curated signal that the raw arXiv
// feed lacks. No auth; response includes abstracts.

import type { RawItem, SourceResult } from "@/lib/ingest/types";
import { classifyDomains } from "@/lib/ingest/classify";

const API_URL = "https://huggingface.co/api/daily_papers";
const KEEP_ITEMS = 10;
const FETCH_TIMEOUT_MS = 10_000;

interface HfPaper {
  paper?: {
    id?: string;
    title?: string;
    summary?: string;
    publishedAt?: string;
    upvotes?: number;
  };
  /** Some responses nest fields at the top level instead. */
  id?: string;
  title?: string;
  summary?: string;
  publishedAt?: string;
  upvotes?: number;
}

export async function fetchHuggingFace(): Promise<SourceResult> {
  const errors: string[] = [];
  try {
    const res = await fetch(API_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": "Ilmpulse/0.1 (hackathon project)" },
    });
    if (!res.ok) {
      return { items: [], errors: [`huggingface: HTTP ${res.status}`] };
    }
    const json = (await res.json()) as HfPaper[];

    const items = json
      .map(unwrap)
      .filter((p): p is NonNullable<ReturnType<typeof unwrap>> => p !== null)
      .sort((a, b) => (b.upvotes ?? 0) - (a.upvotes ?? 0))
      .slice(0, KEEP_ITEMS)
      .map(toRawItem);

    return { items, errors };
  } catch (err) {
    errors.push(
      `huggingface: ${err instanceof Error ? err.message : String(err)}`,
    );
    return { items: [], errors };
  }
}

interface ResolvedPaper {
  id: string;
  title: string;
  summary?: string;
  publishedAt?: string;
  upvotes?: number;
}

function unwrap(entry: HfPaper): ResolvedPaper | null {
  const p = entry.paper ?? entry;
  if (!p.id || !p.title) return null;
  return {
    id: p.id,
    title: p.title,
    summary: p.summary,
    publishedAt: p.publishedAt,
    upvotes: p.upvotes,
  };
}

function toRawItem(p: ResolvedPaper): RawItem {
  const summary = collapse(p.summary ?? "");
  return {
    // Prefix the arXiv-style id so HF and arXiv entries for the same paper
    // collide on the title-dedupe pass, not the (source, external_id) key.
    externalId: `hf-${p.id}`,
    source: "arxiv",
    kind: "paper",
    title: collapse(p.title),
    url: `https://huggingface.co/papers/${p.id}`,
    content: summary,
    tags: ["huggingface-daily"],
    // Per-paper classification from title + abstract — HF Daily Papers is
    // ML-heavy but not exclusively LLMs (vision, audio, systems papers appear).
    domains: classifyDomains(p.title, summary),
    publishedAt: p.publishedAt
      ? new Date(p.publishedAt).toISOString()
      : new Date().toISOString(),
  };
}

function collapse(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}
