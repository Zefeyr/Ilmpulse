// GitHub adapter — REST Search API (https://docs.github.com/en/rest/search).
// There is NO official "Trending" API; we approximate it with recently created
// repos sorted by stars. Unauthenticated limit is 10 req/min; a GITHUB_TOKEN
// raises it to 5,000 req/h.

import type { Domain } from "@/lib/types";
import type { RawItem, SourceResult } from "@/lib/ingest/types";

const MAX_RESULTS = 15;
const FETCH_TIMEOUT_MS = 10_000;

interface SearchRepo {
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  language: string | null;
  topics?: string[];
  created_at: string;
  pushed_at: string;
}

export async function fetchGitHub(): Promise<SourceResult> {
  const errors: string[] = [];
  const since = new Date(Date.now() - 14 * 86400_000)
    .toISOString()
    .slice(0, 10);
  const params = new URLSearchParams({
    q: `created:>${since} stars:>50`,
    sort: "stars",
    order: "desc",
    per_page: String(MAX_RESULTS),
  });

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const res = await fetch(`https://api.github.com/search/repositories?${params}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers,
    });
    if (!res.ok) {
      return {
        items: [],
        errors: [`github: HTTP ${res.status} (rate limited or bad token?)`],
      };
    }
    const json = (await res.json()) as { items?: SearchRepo[] };
    const items = (json.items ?? []).map(toRawItem);
    return { items, errors };
  } catch (err) {
    errors.push(`github: ${err instanceof Error ? err.message : String(err)}`);
    return { items: [], errors };
  }
}

function toRawItem(r: SearchRepo): RawItem {
  const lang = r.language ?? "";
  return {
    externalId: r.full_name,
    source: "github",
    kind: "repo",
    title: r.full_name,
    url: r.html_url,
    content: r.description ?? "",
    tags: (r.topics ?? []).slice(0, 4),
    domains: mapDomains(lang, r.topics ?? []),
    publishedAt: new Date(r.pushed_at || r.created_at).toISOString(),
    stars: r.stargazers_count,
    language: r.language ?? undefined,
  };
}

const LANGUAGE_DOMAINS: Record<string, Domain> = {
  TypeScript: "Web Dev",
  JavaScript: "Web Dev",
  Go: "DevOps",
  Rust: "Tooling",
  Python: "LLMs",
  C: "Hardware & Systems",
  "C++": "Hardware & Systems",
  Zig: "Hardware & Systems",
  Shell: "DevOps",
  Lua: "Tooling",
  Ruby: "Web Dev",
  Java: "Web Dev",
  "C#": "Web Dev",
};

function mapDomains(lang: string, topics: string[]): Domain[] {
  for (const t of topics) {
    if (/^(llm|ai|machine-learning|deep-learning|nlp|agents)$/.test(t)) {
      return ["LLMs"];
    }
    if (/^(security|cryptography|pentesting)$/.test(t)) return ["Cybersecurity"];
    if (/^(kubernetes|docker|devops|terraform)$/.test(t)) return ["DevOps"];
    if (/^(computer-vision|segmentation)$/.test(t)) return ["Computer Vision"];
    if (/^(database|sqlite|postgresql|postgres|mysql|redis)$/.test(t)) return ["Databases"];
    if (/^(data-engineering|data-pipeline|airflow|spark|kafka)$/.test(t)) return ["Data Engineering"];
    if (/^(cli|tui|tooling|developer-tools)$/.test(t)) return ["Tooling"];
    if (/^(privacy|gdpr)$/.test(t)) return ["Privacy & Regulation"];
    if (/^(embedded|hardware|firmware|raspberry-pi|arduino|driver)$/.test(t)) return ["Hardware & Systems"];
  }
  return [LANGUAGE_DOMAINS[lang] ?? "Tooling"];
}
