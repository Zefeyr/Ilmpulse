// Shared types for Ilmpulse UI, typed against the Supabase schema in
// lib/supabase/schema.sql. Fields marked with "not in DB yet" need extra
// columns — raise with Member 1 (infra) before the live-data swap.

export type FeedSource = "arxiv" | "github" | "hackernews";

/** Domain tag used by radar filter pills (UI-level grouping). */
export type Domain =
  | "LLMs"
  | "Web Dev"
  | "DevOps"
  | "Computer Vision"
  | "Cybersecurity"
  | "Databases"
  | "Data Engineering"
  | "Hardware & Systems"
  | "Tooling"
  | "Privacy & Regulation";

/**
 * Single source of truth for the domain taxonomy: the summarizer prompt
 * allow-list and validate() filter, adapter mapping tables, the HN keyword
 * classifier, and the radar domain filter pills all derive from this list.
 * Keep the order stable — it is the pill display order.
 */
export const DOMAINS: readonly Domain[] = [
  "LLMs",
  "Web Dev",
  "DevOps",
  "Computer Vision",
  "Cybersecurity",
  "Databases",
  "Data Engineering",
  "Hardware & Systems",
  "Tooling",
  "Privacy & Regulation",
] as const;

export type FeedItemKind = "paper" | "repo" | "architecture";

/** UI representation of a feed_items row (some fields not in DB yet). */
export interface FeedItem {
  id: string;
  source: FeedSource;
  externalId: string;
  title: string;
  url: string;
  kind: FeedItemKind; // not in DB yet — derive or add a column
  summaryBullets: SummaryBullets | null; // not in DB yet — AI 3-bullet breakdown
  domains: Domain[]; // not in DB yet — derive from tags
  tags: string[];
  publishedAt: string;
  /** Precomputed relative publish label (e.g. "3 days ago") — avoids
      Date.now() in client components under Cache Components. */
  publishedLabel: string;
  /** Source-provided description (e.g. GitHub repo "about" text). */
  description?: string;
  // Repo-specific metrics (not in DB yet)
  starVelocity?: string; // e.g. "+1.8k stars this week"
  starTotal?: string; // e.g. "48.2k total"
  language?: string;
  // Architecture-specific (not in DB yet)
  flowNodes?: [string, string, string]; // Input -> Process -> Output
  tradeOff?: string;
  // Stats
  /** How many users have added this item to a learning plan. */
  planAdds?: number; // not in DB yet — needs count via learning_plans.feed_item_id
  addedToPlan?: boolean;
  /** 1-10 AI relevance score (novelty + usefulness for a junior dev);
      present once the item has been summarized. */
  aiScore?: number;
}

export interface SummaryBullets {
  problem: string;
  innovation: string;
  results: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export type PlanStatus = "to_learn" | "in_progress" | "mastered";

/** UI representation of a learning_plans row. */
export interface LearningPlan {
  id: string;
  feedItemId: string | null;
  topic: string;
  goal: string | null;
  status: PlanStatus;
  isFocus: boolean;
  sourceLabel: string; // e.g. "From Tech Radar • AI Paper"
  domains: Domain[];
  tags: string[];
  /** Markdown scratchpad persisted in learning_plans.notes. */
  notes?: string | null;
  masteredAt?: string;
  masteredSummary?: string;
  tasks: ChecklistTask[];
}

/** How an AI-suggested study resource was classified by the model. */
export type ResourceType =
  | "youtube"
  | "codecademy"
  | "docs"
  | "article"
  | "website"
  | "course"
  | "other";

/** One AI-suggested study source attached to a roadmap step. */
export interface TaskResource {
  label: string;
  url: string;
  type: ResourceType;
}

/** UI representation of a checklist_tasks row (notes not in DB yet). */
export interface ChecklistTask {
  id: string;
  planId: string;
  title: string;
  notes: string | null;
  isCompleted: boolean;
  position: number;
  /** Set when the task was checked; drives weekly/streak stats. */
  completedAt?: string | null;
  /** AI-suggested study sources (jsonb column; null for pre-migration plans). */
  resources?: TaskResource[] | null;
}

export interface PlanStats {
  topicsMastered: number;
  streakDays: number;
  weeklyCompletionPct: number;
  weeklyStepsDone: number;
  weeklyStepsTotal: number;
}
