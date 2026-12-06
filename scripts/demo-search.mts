import { searchArxiv, searchGitHub, searchHackerNews } from "../lib/ingest/sources/search";

const q = process.argv[2] ?? "retrieval augmented generation";
const t0 = Date.now();
const [a, g, h] = await Promise.all([searchArxiv(q), searchGitHub(q), searchHackerNews(q)]);
console.log(`SEARCH "${q}"`);
console.log("arXiv:", a.items.length, JSON.stringify(a.errors));
for (const i of a.items.slice(0, 3)) console.log("  paper:", i.title.slice(0, 65));
console.log("GitHub:", g.items.length, JSON.stringify(g.errors));
for (const i of g.items.slice(0, 3)) console.log("  repo:", i.externalId, "|", i.stars, "stars");
console.log("HN:", h.items.length, JSON.stringify(h.errors));
for (const i of h.items.slice(0, 3)) console.log("  story:", i.title.slice(0, 65));
console.log("ELAPSED", Date.now() - t0, "ms");
