// MOCK DATA — swap for live Supabase queries in lib/queries/ once the
// backend endpoints land. Content mirrors the Stitch design mockups so UI
// can be verified against the designs pixel-for-pixel.

import type {
  Domain,
  FeedItem,
  LearningPlan,
  PlanStats,
} from "@/lib/types";

let idSeq = 0;
const nextId = () => `mock-${++idSeq}`;

/**
 * Stable symbolic IDs for mock feed items. Plans reference feed items through
 * these constants instead of raw string literals, so reordering the feed
 * array cannot silently break plan links.
 */
export const FEED_IDS = {
  deepseekR1: nextId(),
  vllmV2: nextId(),
  graphRag: nextId(),
  dinoV3: nextId(),
  routerEdge: nextId(),
  ebpfMesh: nextId(),
  uvDeploy: nextId(),
  secCodeBench: nextId(),
} as const;

// Mock rows omit publishedLabel — the feed query layer computes it
// server-side from publishedAt.
export const MOCK_FEED_ITEMS: Omit<FeedItem, "publishedLabel">[] = [
  {
    id: FEED_IDS.deepseekR1,
    source: "arxiv",
    externalId: "deepseek-r1",
    title: "DeepSeek-R1: Incentivizing Reasoning via Pure RL",
    url: "https://arxiv.org/abs/2501.12948",
    kind: "paper",
    domains: ["LLMs"],
    tags: ["LLMs", "RL"],
    publishedAt: "2026-12-02",
    summaryBullets: {
      problem:
        "Dense rewards from process supervision are costly to scale for chain-of-thought reasoning.",
      innovation:
        "GRPO reward shaping trains reasoning purely through outcome-based reinforcement learning.",
      results: "79.8% Pass@1 on AIME, a +14.2% absolute gain over prior SFT baselines.",
    },
    planAdds: 128,
    addedToPlan: true,
  },
  {
    id: nextId(),
    source: "github",
    externalId: "vllm-project/vllm-v2",
    title: "vllm-project/vllm-v2",
    url: "https://github.com/vllm-project/vllm",
    kind: "repo",
    domains: ["LLMs", "DevOps"],
    tags: ["LLMs", "DevOps"],
    publishedAt: "2026-12-01",
    summaryBullets: null,
    starVelocity: "+1.8k stars this week",
    starTotal: "48.2k total",
    language: "Python / CUDA",
  },
  {
    id: nextId(),
    source: "hackernews",
    externalId: "agentic-graphrag",
    title: "Agentic GraphRAG Pipeline",
    url: "https://news.ycombinator.com/item?id=mock",
    kind: "architecture",
    domains: ["LLMs"],
    tags: ["LLMs", "RAG"],
    publishedAt: "2026-11-30",
    summaryBullets: {
      problem: "Vector-only RAG misses multi-hop relations across documents.",
      innovation: "Hybrid retrieval routes queries between graph traversal and vector search.",
      results: "+38% multi-hop recall at the cost of ~180ms graph traversal latency.",
    },
    flowNodes: ["Query", "Graph", "Context"],
    tradeOff: "+38% multi-hop recall vs. 180ms graph traversal latency",
    planAdds: 64,
  },
  {
    id: nextId(),
    source: "arxiv",
    externalId: "dinov3",
    title: "DINOv3: 7B Vision Backbone",
    url: "https://arxiv.org/abs/mock-dinov3",
    kind: "paper",
    domains: ["Computer Vision"],
    tags: ["Vision"],
    publishedAt: "2026-11-28",
    summaryBullets: {
      problem: "Dense self-supervised features degrade at high resolution.",
      innovation: "Gram-anchoring loss preserves patch-level feature stability.",
      results: "86.4 mIoU zero-shot segmentation on 4K images.",
    },
    planAdds: 97,
  },
  {
    id: nextId(),
    source: "github",
    externalId: "tanstack/router-edge",
    title: "tanstack/router-edge",
    url: "https://github.com/tanstack/router",
    kind: "repo",
    domains: ["Web Dev"],
    tags: ["Web Dev"],
    publishedAt: "2026-11-30",
    summaryBullets: null,
    starVelocity: "+940 stars/wk",
    starTotal: "19.4k total",
    language: "TypeScript",
  },
  {
    id: nextId(),
    source: "hackernews",
    externalId: "ebpf-zero-trust-mesh",
    title: "eBPF Zero-Trust Mesh",
    url: "https://news.ycombinator.com/item?id=mock2",
    kind: "architecture",
    domains: ["Cybersecurity", "DevOps"],
    tags: ["Cybersecurity", "DevOps"],
    publishedAt: "2026-11-29",
    summaryBullets: {
      problem: "Sidecar proxies add 12% RAM overhead per pod.",
      innovation: "eBPF programs enforce mTLS directly in the kernel.",
      results: "Cuts 12% sidecar RAM overhead; requires Linux 6.1+.",
    },
    flowNodes: ["Socket", "eBPF", "mTLS"],
    tradeOff: "Cuts 12% sidecar RAM overhead; requires Linux 6.1+",
    planAdds: 41,
  },
  {
    id: nextId(),
    source: "github",
    externalId: "astral-sh/uv-deploy",
    title: "astral-sh/uv-deploy",
    url: "https://github.com/astral-sh/uv",
    kind: "repo",
    domains: ["DevOps"],
    tags: ["DevOps"],
    publishedAt: "2026-11-29",
    summaryBullets: null,
    starVelocity: "+1.4k stars this week",
    starTotal: "31.6k total",
    language: "Rust",
  },
  {
    id: nextId(),
    source: "arxiv",
    externalId: "seccodebench",
    title: "SecCodeBench: LLM API Audits",
    url: "https://arxiv.org/abs/mock-seccode",
    kind: "paper",
    domains: ["Cybersecurity", "Web Dev"],
    tags: ["Cybersecurity"],
    publishedAt: "2026-11-24",
    summaryBullets: {
      problem: "LLM-generated code is widely deployed without security audits.",
      innovation: "Taint-graph verification combined with targeted fuzzing harnesses.",
      results: "Found 34% authorization bypass rate in generated API endpoints.",
    },
    planAdds: 35,
  },
];

const RAW_PLANS: Omit<LearningPlan, "tasks">[] = [
  {
    id: nextId(),
    feedItemId: FEED_IDS.deepseekR1,
    topic: "DeepSeek-R1: Pure RL Reasoning",
    goal: "Understand and demo pure-RL reasoning",
    status: "in_progress",
    isFocus: true,
    sourceLabel: "From Tech Radar • AI Paper",
    domains: ["LLMs"],
    tags: ["LLMs"],
  },
  {
    id: nextId(),
    feedItemId: FEED_IDS.vllmV2,
    topic: "vllm-project/vllm-v2",
    goal: "Deploy and load-test vLLM",
    status: "in_progress",
    isFocus: false,
    sourceLabel: "From Tech Radar • GitHub Repo",
    domains: ["LLMs", "DevOps"],
    tags: ["DevOps"],
  },
  {
    id: nextId(),
    feedItemId: FEED_IDS.graphRag,
    topic: "Agentic GraphRAG Pipeline",
    goal: null,
    status: "to_learn",
    isFocus: false,
    sourceLabel: "From Tech Radar • Architecture",
    domains: ["LLMs"],
    tags: ["LLMs"],
  },
  {
    id: nextId(),
    feedItemId: FEED_IDS.ebpfMesh,
    topic: "eBPF Zero-Trust Mesh",
    goal: null,
    status: "to_learn",
    isFocus: false,
    sourceLabel: "From Tech Radar • Cybersecurity",
    domains: ["Cybersecurity", "DevOps"],
    tags: ["DevOps"],
  },
  {
    id: nextId(),
    feedItemId: null,
    topic: "DINOv3: 7B Vision Backbone",
    goal: null,
    status: "mastered",
    isFocus: false,
    sourceLabel: "From Tech Radar • Computer Vision",
    domains: ["Computer Vision"],
    tags: ["Vision"],
    masteredAt: "2026-11-30",
    masteredSummary:
      "Built zero-shot segmentation notebook with Gram-anchored checkpoint.",
  },
  {
    id: nextId(),
    feedItemId: null,
    topic: "astral-sh/uv-deploy",
    goal: null,
    status: "mastered",
    isFocus: false,
    sourceLabel: "From Tech Radar • GitHub Repo",
    domains: ["DevOps"],
    tags: ["DevOps"],
    masteredAt: "2026-11-27",
    masteredSummary:
      "Migrated CI Dockerfiles to deterministic Rust OCI layer caching.",
  },
];

// Mock task templates per plan topic, matching the design mockups.
const TASK_TEMPLATES: Record<string, string[]> = {
  "DeepSeek-R1: Pure RL Reasoning": [
    "Read AI TL;DR breakdown",
    "Study GRPO reward equation",
    "Run 7B distilled model locally",
    "Build math verifier mini-demo",
  ],
  "vllm-project/vllm-v2": [
    "Clone repo & read serve docs",
    "Start disaggregated prefill container",
    "Load-test TTFT at 64 concurrency",
    "Document KV-cache flags in vault",
  ],
  "Agentic GraphRAG Pipeline": [
    "Read AI architecture summary",
    "Map entity router & graph schema",
    "Run Neo4j + LangGraph quickstart",
    "Benchmark multi-hop recall demo",
  ],
  "eBPF Zero-Trust Mesh": [
    "Read sidecarless trade-off brief",
    "Verify Linux 6.1+ kernel lab VM",
    "Inspect Cilium mTLS policy",
    "Measure P99 pod latency",
  ],
};

// Pre-checked step counts per plan topic, matching the design mockups.
const COMPLETED_COUNTS: Record<string, number> = {
  "DeepSeek-R1: Pure RL Reasoning": 3,
  "vllm-project/vllm-v2": 2,
  "Agentic GraphRAG Pipeline": 0,
  "eBPF Zero-Trust Mesh": 1,
};

export const MOCK_LEARNING_PLANS: LearningPlan[] = RAW_PLANS.map((plan) => ({
  ...plan,
  tasks: (TASK_TEMPLATES[plan.topic] ?? []).map((title, position) => ({
    id: nextId(),
    planId: plan.id,
    title,
    notes: null,
    isCompleted: position < (COMPLETED_COUNTS[plan.topic] ?? 0),
    position,
  })),
}));

export const MOCK_PLAN_STATS: PlanStats = {
  topicsMastered: 12,
  streakDays: 9,
  weeklyCompletionPct: 84,
  weeklyStepsDone: 16,
  weeklyStepsTotal: 19,
};

/**
 * Suggested learning plan catalog — matched client-side against the domains
 * of items saved from the Tech Radar. Mock until the AI suggestion endpoint
 * lands; the roadmap steps preview what /api/generate-plan will return.
 */
export interface PlanSuggestion {
  id: string;
  topic: string;
  /** Domain this suggestion is keyed to (matched against saved items). */
  domain: Domain;
  reason: string;
  sourceLabel: string;
  roadmap: string[];
}

export const PLAN_SUGGESTIONS: PlanSuggestion[] = [
  {
    id: "sugg-prompt-eng",
    topic: "Prompt Engineering Roadmap",
    domain: "LLMs",
    reason: "Based on the LLM papers you saved",
    sourceLabel: "Suggested • #LLMs interest",
    roadmap: [
      "Learn zero-shot vs few-shot prompting patterns",
      "Practice chain-of-thought & ReAct loops",
      "Build a structured-output prompt library",
      "Benchmark and iterate on eval sets",
    ],
  },
  {
    id: "sugg-zero-trust",
    topic: "Zero-Trust Deployment Roadmap",
    domain: "DevOps",
    reason: "Based on the DevOps repos you saved",
    sourceLabel: "Suggested • #DevOps interest",
    roadmap: [
      "Map service identity with mTLS fundamentals",
      "Configure eBPF-based network policies",
      "Harden a staging cluster end to end",
      "Run an authorization-bypass audit",
    ],
  },
  {
    id: "sugg-seccode",
    topic: "LLM Code Security Fundamentals",
    domain: "Cybersecurity",
    reason: "Based on the security signals you saved",
    sourceLabel: "Suggested • #Cybersecurity interest",
    roadmap: [
      "Study the OWASP LLM top-10 classes",
      "Set up taint-graph analysis on sample code",
      "Fuzz generated API endpoints locally",
      "Write an audit report for one real project",
    ],
  },
  {
    id: "sugg-vision",
    topic: "Modern Vision Transformers Roadmap",
    domain: "Computer Vision",
    reason: "Based on the vision papers you saved",
    sourceLabel: "Suggested • #ComputerVision interest",
    roadmap: [
      "Read the ViT patch-embedding primer",
      "Reproduce a zero-shot segmentation demo",
      "Fine-tune on a small custom dataset",
      "Compare mIoU against a CNN baseline",
    ],
  },
  {
    id: "sugg-webdev",
    topic: "Edge-First Web Architecture Roadmap",
    domain: "Web Dev",
    reason: "Based on the web dev repos you saved",
    sourceLabel: "Suggested • #WebDev interest",
    roadmap: [
      "Learn streaming SSR route patterns",
      "Add typed search-param validation",
      "Deploy an edge-rendered demo app",
      "Profile and tune TTFT end to end",
    ],
  },
];
