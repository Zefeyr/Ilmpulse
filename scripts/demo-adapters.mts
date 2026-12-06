import { fetchArxiv } from "../lib/ingest/sources/arxiv";
import { fetchGitHub } from "../lib/ingest/sources/github";
import { fetchHackerNews } from "../lib/ingest/sources/hn";
import { fetchHuggingFace } from "../lib/ingest/sources/huggingface";

const t0 = Date.now();
const [a, g, h, hf] = await Promise.all([
  fetchArxiv(),
  fetchGitHub(),
  fetchHackerNews(),
  fetchHuggingFace(),
]);

console.log("=== arXiv:", a.items.length, "items | errors:", JSON.stringify(a.errors));
for (const i of a.items.slice(0, 3)) console.log("  paper:", i.externalId, "|", i.title.slice(0, 60));

console.log("=== HF Daily Papers:", hf.items.length, "items | errors:", JSON.stringify(hf.errors));
for (const i of hf.items.slice(0, 3)) console.log("  paper:", i.externalId, "|", i.title.slice(0, 60));

console.log("=== GitHub:", g.items.length, "items | errors:", JSON.stringify(g.errors));
for (const i of g.items.slice(0, 3)) console.log("  repo:", i.externalId, "|", i.stars, "stars |", i.language);

console.log("=== HackerNews:", h.items.length, "items | errors:", JSON.stringify(h.errors));
for (const i of h.items.slice(0, 3)) console.log("  story:", i.title.slice(0, 65));

// Cross-source dedupe preview (same logic as the ingest route)
const all = [...a.items, ...hf.items, ...g.items, ...h.items];
const titles = new Set<string>();
let dupes = 0;
for (const i of all) {
  const t = i.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  if (t.length > 20 && titles.has(t)) { dupes++; continue; }
  if (t.length > 20) titles.add(t);
}
console.log("TOTAL", all.length, "items | cross-source dupes:", dupes, "| ELAPSED", Date.now() - t0, "ms");
