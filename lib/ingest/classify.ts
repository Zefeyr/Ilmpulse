// Keyword domain classifier for Hacker News stories. The HN API returns
// title + metadata only (never the linked article), so classification works
// from the title plus any self-post text. The AI summarizer overrides these
// domains when it produces a valid classification; this is the fallback for
// the (budget-capped) items it never reaches.

import { DOMAINS, type Domain } from "@/lib/types";

/** All domains written by adapters/classifiers must pass this check. */
export function isDomain(d: string): d is Domain {
  return (DOMAINS as readonly string[]).includes(d);
}

const DOMAIN_KEYWORDS: readonly [Domain, RegExp][] = [
  ["LLMs", /\b(llm|llms|gpt|openai|anthropic|claude|gemini|deepseek|llama|mistral|transformer|inference|fine-?tun\w*|rag|prompt|embedding|token(s|ization|izer)?|language model|chatbot|copilot|agent)s?\b/i],
  ["Computer Vision", /\b(vision|segmentation|image|video|detection|yolo|cnn|convolution|ocr|diffusion)\b/i],
  ["Cybersecurity", /\b(hack(s|ed|ing|er)?|breach|exploit|vulnerabilit\w+|malware|ransomware|phishing|cve-|zero-?day|cryptograph\w+|encryption|pentest)\b/i],
  ["DevOps", /\b(kubernetes|k8s|docker|devops|terraform|ansible|serverless|lambda|continuous integration|ci\/cd|infrastructure|observabilit\w+|monitoring|nginx|load balanc\w+)\b/i],
  ["Databases", /\b(database|sql|sqlite|postgres\w*|mysql|mongodb|redis|vector database|query optimiz\w+|oltp|olap)\b/i],
  ["Data Engineering", /\b(spark|airflow|kafka|etl|data pipeline|data engineering|warehouse|dbt|parquet|lakehouse|stream processing)\b/i],
  ["Hardware & Systems", /\b(cpu|gpu|nvidia|chip|asic|fpga|silicon|kernel|os|operating system|driver|embedded|firmware|memory|cache|compiler|rust|c\+\+|latency|throughput)\b/i],
  ["Tooling", /\b(cli|command line|tui|editor|neovim|vim|emacs|jetbrains|debugger|linter|git(hub)?(?!.*(action))|open source tool|productivity tool)\b/i],
  ["Privacy & Regulation", /\b(gdpr|privacy|surveillance|regulation|lawsuit|ftc|eu act|antitrust|data protection|censorship|tracking)\b/i],
  ["Web Dev", /\b(web|browser|javascript|typescript|css|html|react|vue|svelte|angular|node\.?js|frontend|backend|full[- ]?stack|api|http|dns|webassembly|wasm)\b/i],
];

/** Most plausible single domain for an HN story with no keyword hit. */
const FALLBACK_DOMAIN: Domain = "Tooling";

/**
 * Classify an HN story from its title + self-post text into 1-2 domains.
 * Rules are ordered: first two distinct matches win (the summarizer's
 * 0-2-domain shape). Falls back to the source default when nothing matches.
 */
export function classifyDomains(title: string, text = ""): Domain[] {
  const haystack = `${title} ${text}`;
  const found: Domain[] = [];
  for (const [domain, pattern] of DOMAIN_KEYWORDS) {
    if (pattern.test(haystack) && !found.includes(domain)) {
      found.push(domain);
      if (found.length === 2) break;
    }
  }
  return found.length > 0 ? found : [FALLBACK_DOMAIN];
}
