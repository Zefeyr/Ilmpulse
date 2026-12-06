// Learning plan queries backed by live Supabase data (private per user via
// RLS). Falls back to the mock fixtures when the user is anonymous or
// Supabase is unconfigured, so the UI never breaks during demos.

import { MOCK_LEARNING_PLANS, MOCK_PLAN_STATS } from "@/lib/mocks/data";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type { LearningPlan, PlanStatus, PlanStats } from "@/lib/types";

interface PlanRow {
  id: string;
  topic: string;
  goal: string | null;
  status: string | null;
  is_focus: boolean | null;
  feed_item_id: string | null;
  notes: string | null;
  created_at: string;
  checklist_tasks: {
    id: string;
    title: string;
    notes: string | null;
    is_completed: boolean;
    position: number;
  }[];
}

const STATUSES: PlanStatus[] = ["to_learn", "in_progress", "mastered"];

export async function getLearningPlans(): Promise<LearningPlan[]> {
  const rows = await fetchPlanRows();

  // Demo mode only: signed-out/failed reads return an empty list in
  // production — never fabricated personal data.
  if (!rows && process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return MOCK_LEARNING_PLANS;
  }

  return (rows ?? []).map((row): LearningPlan => ({
    id: row.id,
    feedItemId: row.feed_item_id,
    topic: row.topic,
    goal: row.goal,
    status: STATUSES.includes(row.status as PlanStatus)
      ? (row.status as PlanStatus)
      : "to_learn",
    isFocus: row.is_focus ?? false,
    // Mock-driven label the UI still expects; the real linked source title
    // resolves from feed_item_id via sourceRefFor in the hub.
    sourceLabel: row.feed_item_id ? "From Tech Radar" : "Custom Topic",
    domains: [],
    tags: [],
    notes: row.notes,
    tasks: (row.checklist_tasks ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((t) => ({
        id: t.id,
        planId: row.id,
        title: t.title,
        notes: t.notes,
        isCompleted: t.is_completed,
        position: t.position,
      })),
  }));
}

/**
 * Plans are private (RLS), so this must use the cookie-backed SSR client.
 * Anonymous visitors resolve to null → mock fallback in getLearningPlans.
 */
async function fetchPlanRows(): Promise<PlanRow[] | null> {
  const supabase = await createServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return null;

  const { data, error } = await supabase
    .from("learning_plans")
    .select(
      `id, topic, goal, status, is_focus, feed_item_id, notes, created_at,
       checklist_tasks ( id, title, notes, is_completed, position )`,
    )
    .eq("user_id", auth.user.id)
    .order("created_at", { ascending: false });

  if (error || !data) return null;
  return data as unknown as PlanRow[];
}

export async function getPlanStats(): Promise<PlanStats> {
  const plans = await getLearningPlans();
  const anonymous =
    plans.length === 0 && (await fetchPlanRows()) === null;

  // Demo mode only (see getLearningPlans).
  if (anonymous && process.env.NEXT_PUBLIC_DEMO_MODE === "true") {
    return MOCK_PLAN_STATS;
  }

  const mastered = plans.filter((p) => p.status === "mastered").length;
  const allTasks = plans.flatMap((p) => p.tasks);
  const done = allTasks.filter((t) => t.isCompleted).length;

  return {
    topicsMastered: mastered,
    streakDays: computeStreak(plans),
    weeklyCompletionPct:
      allTasks.length === 0 ? 0 : Math.round((done / allTasks.length) * 100),
    weeklyStepsDone: done,
    weeklyStepsTotal: allTasks.length,
  };
}

export async function getPlanCount(): Promise<number> {
  const plans = await getLearningPlans();
  return plans.filter((p) => p.status !== "mastered").length;
}

/** Streak = consecutive days (back from today) with a completed task. */
function computeStreak(plans: LearningPlan[]): number {
  // checklist_tasks has no completion timestamp in the MVP schema, so we
  // approximate: a streak exists while any task is completed. Add a
  // completed_at column when history analytics matter.
  const hasDone = plans.some((p) => p.tasks.some((t) => t.isCompleted));
  return hasDone ? 1 : 0;
}
