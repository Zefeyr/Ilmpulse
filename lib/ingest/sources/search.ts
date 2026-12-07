// Keyword search adapters — user-triggered queries against the free public
// APIs (no keys required). Results are ephemeral: returned to the client,
// never written to feed_items. Promoting a result happens via Save/Add-to-plan,
// which reuses the ingest upsert path.

import type { Domain } from "@/lib/types";
import type { RawItem } from "@/lib/ingest/types";
import { classifyDomains } from "@/lib/ingest/classify";
import { XMLParser } from "fast-xml-parser";

const FETCH_TIMEOUT_MS = 10_000;
const UA = "Ilmpulse/0.1 (hackathon project)";

export interface SearchResult {
  items: RawItem[];
  errors: string[];
}

function sanitize(query: string): string {
  // Strip characters that would break URL queries or inject API syntax.
  return query.replace(/[":()<>\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}

// ---------------------------------------------------------------------------
// arXiv — same Atom API as the ingest adapter, keyword query instead of category
// ---------------------------------------------------------------------------

interface ParsedEntry {
  id?: string;
  title?: string;
  summary?: string;
  published?: string;
  "arxiv:primary_category"?: { "@_term"?: string };
  category?: Array<{ "@_term"?: string } | undefined>;
}

export async function searchArxiv(query: string): Promise<SearchResult> {
  const q = sanitize(query);
  if (!q) return { items: [], errors: [] };
  try {
    const url =
      `https://export.arxiv.org/api/query?search_query=all:"${encodeURIComponent(q)}"` +
      `&sortBy=relevance&max_results=10`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return { items: [], errors: [`arxiv: HTTP ${res.status}`] };

    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
    const doc = parser.parse(await res.text()) as {
      feed?: { entry?: ParsedEntry | ParsedEntry[] };
    };
    const rawEntries = doc.feed?.entry ?? [];
    const entries = Array.isArray(rawEntries) ? rawEntries : [rawEntries];

    const items = entries
      .map((e): RawItem | null => {
        const id = (e.id ?? "").replace(/^https?:\/\/arxiv\.org\/abs\//, "").trim();
        if (!id) return null;
        return {
          externalId: id,
          source: "arxiv",
          kind: "paper",
          title: (e.title ?? "").replace(/\s+/g, " ").trim(),
          url: `https://arxiv.org/abs/${id}`,
          content: (e.summary ?? "").replace(/\s+/g, " ").trim(),
          tags: toTermArray(e.category).slice(0, 4),
          domains: mapArxivDomain(e["arxiv:primary_category"]?.["@_term"] ?? ""),
          publishedAt: new Date(e.published || Date.now()).toISOString(),
        };
      })
      .filter((i): i is RawItem => i !== null);
    return { items, errors: [] };
  } catch (err) {
    return { items: [], errors: [`arxiv: ${msg(err)}`] };
  }
}

function toTermArray(cat: ParsedEntry["category"]): string[] {
  const list = cat == null ? [] : Array.isArray(cat) ? cat : [cat];
  return list.map((c) => c?.["@_term"] ?? "").filter(Boolean);
}

const ARXIV_DOMAINS: Record<string, Domain> = {
  "cs.AI": "LLMs", "cs.LG": "LLMs", "cs.CL": "LLMs",
  "cs.CV": "Computer Vision", "cs.SE": "Web Dev", "cs.CR": "Cybersecurity",
  "cs.DB": "Databases", "cs.DC": "Hardware & Systems", "cs.AR": "Hardware & Systems",
  "cs.OS": "Hardware & Systems", "cs.NI": "Hardware & Systems", "cs.PL": "Tooling",
  "cs.RO": "Hardware & Systems", "cs.IR": "Data Engineering", "cs.HC": "Web Dev",
  "eess.SY": "Hardware & Systems",
};

function mapArxivDomain(primary: string): Domain[] {
  return [ARXIV_DOMAINS[primary] ?? "LLMs"];
}

// ---------------------------------------------------------------------------
// GitHub — same Search API as ingest, relevance/sorted by stars
// ---------------------------------------------------------------------------

interface SearchRepo {
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  topics?: string[];
  pushed_at: string;
}

export async function searchGitHub(query: string): Promise<SearchResult> {
  const q = sanitize(query);
  if (!q) return { items: [], errors: [] };
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const params = new URLSearchParams({
      q: `${q} in:name,description,readme stars:>20`,
      sort: "stars",
      order: "desc",
      per_page: "10",
    });
    const res = await fetch(`https://api.github.com/search/repositories?${params}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers,
    });
    if (!res.ok) return { items: [], errors: [`github: HTTP ${res.status}`] };
    const json = (await res.json()) as { items?: SearchRepo[] };
    const items = (json.items ?? []).map((r): RawItem => ({
      externalId: r.full_name,
      source: "github",
      kind: "repo",
      title: r.full_name,
      url: r.html_url,
      content: r.description ?? "",
      tags: (r.topics ?? []).slice(0, 4),
      domains: [githubDomain(r.language ?? "", r.topics ?? [])],
      publishedAt: new Date(r.pushed_at || Date.now()).toISOString(),
      stars: r.stargazers_count,
      language: r.language ?? undefined,
    }));
    return { items, errors: [] };
  } catch (err) {
    return { items: [], errors: [`github: ${msg(err)}`] };
  }
}

function githubDomain(lang: string, topics: string[]): Domain {
  for (const t of topics) {
    if (/^(llm|ai|machine-learning|deep-learning|nlp|agents)$/.test(t)) return "LLMs";
    if (/^(security|cryptography|pentesting)$/.test(t)) return "Cybersecurity";
    if (/^(kubernetes|docker|devops|terraform)$/.test(t)) return "DevOps";
    if (/^(computer-vision|segmentation)$/.test(t)) return "Computer Vision";
    if (/^(database|sqlite|postgresql|postgres|mysql|redis)$/.test(t)) return "Databases";
    if (/^(data-engineering|data-pipeline|airflow|spark|kafka)$/.test(t)) return "Data Engineering";
    if (/^(cli|tui|tooling|developer-tools)$/.test(t)) return "Tooling";
    if (/^(privacy|gdpr)$/.test(t)) return "Privacy & Regulation";
    if (/^(embedded|hardware|firmware|raspberry-pi|arduino|driver)$/.test(t)) return "Hardware & Systems";
  }
  const map: Record<string, Domain> = {
    Python: "LLMs", TypeScript: "Web Dev", JavaScript: "Web Dev",
    Go: "DevOps", Rust: "Tooling",
  };
  return map[lang] ?? "Tooling";
}

// ---------------------------------------------------------------------------
// Hacker News — Algolia search API (https://hn.algolia.com/api), no auth
// ---------------------------------------------------------------------------

interface AlgoliaHit {
  objectID: string;
  title?: string | null;
  url?: string | null;
  points?: number;
  num_comments?: number;
  created_at_i?: number;
  story_text?: string | null;
}

export async function searchHackerNews(query: string): Promise<SearchResult> {
  const q = sanitize(query);
  if (!q) return { items: [], errors: [] };
  try {
    const params = new URLSearchParams({
      query: q,
      tags: "story",
      hitsPerPage: "10",
    });
    const res = await fetch(`https://hn.algolia.com/api/v1/search?${params}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return { items: [], errors: [`hn: HTTP ${res.status}`] };
    const json = (await res.json()) as { hits?: AlgoliaHit[] };
    const items = (json.hits ?? [])
      .filter((h) => h.title)
      .map((h): RawItem => {
        const text = h.story_text
          ? h.story_text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
          : "";
        return {
          externalId: h.objectID,
          source: "hackernews",
          kind: "architecture",
          title: (h.title ?? "").trim(),
          url: h.url ?? `https://news.ycombinator.com/item?id=${h.objectID}`,
          content: [
            text,
            `Hacker News discussion: ${h.points ?? 0} points, ${h.num_comments ?? 0} comments.`,
          ].filter(Boolean).join(" "),
          tags: ["hackernews"],
          // Same per-item classifier as the ingest adapter — promoted search
          // results must not reintroduce the blanket domain.
          domains: classifyDomains(h.title ?? "", text),
          publishedAt: new Date((h.created_at_i ?? Date.now() / 1000) * 1000).toISOString(),
        };
      });
    return { items, errors: [] };
  } catch (err) {
    return { items: [], errors: [`hn: ${msg(err)}`] };
  }
}

function msg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
