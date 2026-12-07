// Classifier check: feed representative HN titles through the keyword
// classifier (the ingest + search paths use the same function) and verify
// the domains spread across the taxonomy. No network or DB needed.

import { classifyDomains } from "../lib/ingest/classify";

const titles = [
  "SQLite as an application file format",
  "A Rust CLI for fast grep",
  "Show HN: Self-hosted Llama inference",
  "Kubernetes is eating the world",
  "New CVPR paper on segmentation",
];

const results = titles.map((t) => ({ title: t, domains: classifyDomains(t) }));
for (const r of results) {
  console.log(`  ${r.title}\n    -> ${r.domains.join(", ")}`);
}

const distinct = new Set(results.flatMap((r) => r.domains));
console.log(`distinct domains: ${distinct.size} (${[...distinct].join(", ")})`);
if (distinct.size < 4) {
  console.error("FAIL: fewer than 4 distinct domains across the 5 titles");
  process.exit(1);
}
console.log("PASS");
