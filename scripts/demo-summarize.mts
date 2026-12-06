// Live test of the production summarizer (lib/ingest/summarize.ts) —
// the exact code path the cron ingest uses.

import { summarizeItem, isSummarizerEnabled } from "../lib/ingest/summarize";
import { fetchHuggingFace } from "../lib/ingest/sources/huggingface";

if (!isSummarizerEnabled()) {
  console.log("ILMU_API_KEY not set — set it in .env.local first");
  process.exit(1);
}

const { items } = await fetchHuggingFace();
const sample = items.slice(0, 3);

for (const item of sample) {
  const t0 = Date.now();
  const summary = await summarizeItem(item);
  if (summary) {
    console.log(`✓ "${item.title.slice(0, 55)}" (${Date.now() - t0}ms)`);
    console.log(`  problem:   ${summary.problem.slice(0, 90)}`);
    console.log(`  innovation:${summary.innovation.slice(0, 90)}`);
    console.log(`  outcome:   ${summary.outcome.slice(0, 90)}`);
    console.log(`  steps: ${summary.checklistSteps.length} | domains: ${summary.domains.join(",")}`);
  } else {
    console.log(`✗ "${item.title.slice(0, 55)}" — validation failed after retries`);
  }
}
