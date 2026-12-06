// Live test of AI relevance scoring across different item qualities.
import { summarizeItem } from "../lib/ingest/summarize";

const cases = [
  { kind: "paper", source: "arxiv", title: "DeepSeek-R1: Incentivizing Reasoning via Pure RL", content: "We introduce DeepSeek-R1, a large-scale reinforcement learning approach that incentivizes reasoning in LLMs without supervised fine-tuning. R1 achieves performance comparable to OpenAI-o1 across math, code, and reasoning benchmarks. We open-source the weights and reveal the training recipe." },
  { kind: "repo", source: "github", title: "some-dev/todo-cli", content: "A simple command-line todo list tool written in TypeScript. Stores items in a JSON file." },
  { kind: "story", source: "hackernews", title: "Show HN: I built a CSS-only carousel", content: "I made a carousel that works with zero JavaScript using scroll-snap and anchor links. Demo linked." },
];
for (const c of cases) {
  const s = await summarizeItem(c);
  console.log(`${s ? "score " + s.aiScore + "/10" : "FAILED"} — ${c.title}`);
}
