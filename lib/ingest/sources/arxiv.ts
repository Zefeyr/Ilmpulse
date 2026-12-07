// arXiv adapter — official Atom API (https://info.arxiv.org/help/api/user-guide.html).
// No auth; courtesy rate limit is ~1 request / 3s (one request per run is fine).

import { XMLParser } from "fast-xml-parser";

import type { Domain } from "@/lib/types";
import type { RawItem, SourceResult } from "@/lib/ingest/types";

const API_URL = "https://export.arxiv.org/api/query";
const CATEGORIES = "cs.AI+OR+cs.LG+OR+cs.SE";
const MAX_RESULTS = 15;
const FETCH_TIMEOUT_MS = 10_000;

interface ArxivEntry {
  id: string;
  title: string;
  summary: string;
  published: string;
  primaryCategory: string;
  categories: string[];
  link: string;
}

export async function fetchArxiv(): Promise<SourceResult> {
  const errors: string[] = [];
  try {
    const url = `${API_URL}?search_query=cat:${CATEGORIES}&sortBy=submittedDate&sortOrder=descending&max_results=${MAX_RESULTS}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": "Ilmpulse/0.1 (hackathon project)" },
    });
    if (!res.ok) {
      return { items: [], errors: [`arxiv: HTTP ${res.status}`] };
    }
    const xml = await res.text();
    const entries = parseAtomEntries(xml);
    const items = entries.map(toRawItem);
    return { items, errors };
  } catch (err) {
    errors.push(`arxiv: ${err instanceof Error ? err.message : String(err)}`);
    return { items: [], errors };
  }
}

interface ParsedEntry {
  id?: string;
  title?: string;
  summary?: string;
  published?: string;
  link?: unknown;
  "arxiv:primary_category"?: { "@_term"?: string };
  category?: Array<{ "@_term"?: string } | undefined>;
}

/** Minimal Atom feed parser (namespace-agnostic). */
function parseAtomEntries(xml: string): ArxivEntry[] {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@_",
  });
  const doc = parser.parse(xml) as {
    feed?: { entry?: ParsedEntry | ParsedEntry[] };
  };
  const rawEntries = doc.feed?.entry ?? [];
  const entries = Array.isArray(rawEntries) ? rawEntries : [rawEntries];
  return entries.map((e: ParsedEntry): ArxivEntry => ({
    id: (e.id ?? "").replace(/^https?:\/\/arxiv\.org\/abs\//, "").trim(),
    title: collapse(e.title ?? ""),
    summary: collapse(e.summary ?? ""),
    published: e.published ?? "",
    primaryCategory: e["arxiv:primary_category"]?.["@_term"] ?? "",
    categories: toTermArray(e.category),
    link: Array.isArray(e.link)
      ? String(e.link[0]?.["@_href"] ?? "")
      : String(e.id ?? ""),
  }));
}

/** XMLParser yields an object (not array) when a category appears once. */
function toTermArray(cat: ParsedEntry["category"]): string[] {
  const list = cat == null ? [] : Array.isArray(cat) ? cat : [cat];
  return list.map((c) => c?.["@_term"] ?? "").filter(Boolean);
}

function toRawItem(e: ArxivEntry): RawItem {
  return {
    externalId: e.id,
    source: "arxiv",
    kind: "paper",
    title: e.title,
    url: `https://arxiv.org/abs/${e.id}`,
    content: e.summary,
    tags: e.categories.slice(0, 4),
    domains: mapDomains(e.primaryCategory, e.categories),
    publishedAt: new Date(e.published || Date.now()).toISOString(),
  };
}

const DOMAIN_MAP: Record<string, Domain> = {
  "cs.AI": "LLMs",
  "cs.LG": "LLMs",
  "cs.CL": "LLMs",
  "cs.CV": "Computer Vision",
  "cs.SE": "Web Dev",
  "cs.CR": "Cybersecurity",
  "cs.DB": "Databases",
  "cs.DC": "Hardware & Systems",
  "cs.AR": "Hardware & Systems",
  "cs.OS": "Hardware & Systems",
  "cs.NI": "Hardware & Systems",
  "eess.SY": "Hardware & Systems",
  "cs.PL": "Tooling",
  "cs.RO": "Hardware & Systems",
  "cs.IR": "Data Engineering",
  "cs.HC": "Web Dev",
};

function mapDomains(primary: string, all: string[]): Domain[] {
  const domain = DOMAIN_MAP[primary];
  if (domain) return [domain];
  for (const cat of all) {
    if (DOMAIN_MAP[cat]) return [DOMAIN_MAP[cat]];
  }
  return ["LLMs"];
}

function collapse(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}
