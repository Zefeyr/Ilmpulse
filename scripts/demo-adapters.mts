import { fetchArxiv } from "../lib/ingest/sources/arxiv";
import { fetchGitHub } from "../lib/ingest/sources/github";
import { fetchHackerNews } from "../lib/ingest/sources/hn";

const t0 = Date.now();
const [a, g, h] = await Promise.all([
  fetchArxiv(),
  fetchGitHub(),
  fetchHackerNews(),
]);

console.log("=== arXiv:", a.items.length, "items | errors:", JSON.stringify(a.errors));
for (const i of a.items.slice(0, 5)) {
  console.log("  paper:", i.externalId, "|", i.title.slice(0, 65));
}

console.log("=== GitHub:", g.items.length, "items | errors:", JSON.stringify(g.errors));
for (const i of g.items.slice(0, 5)) {
  console.log("  repo:", i.externalId, "|", i.stars, "stars |", i.language);
}

console.log("=== HackerNews:", h.items.length, "items | errors:", JSON.stringify(h.errors));
for (const i of h.items.slice(0, 5)) {
  console.log("  story:", i.title.slice(0, 70));
}

console.log("ELAPSED:", Date.now() - t0, "ms");
