// Learning plan queries backed by live Supabase data (private per user via
// RLS). Anonymous or failed reads resolve to empty — the UI shows honest
// empty states, never fabricated data.

import { io } from "next/cache";

import { createClient as createServerClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/queries/user";
import type {
  LearningPlan,
  PlanStatus,
  PlanStats,
  TaskResource,
} from "@/lib/types";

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
    completed_at: string | null;
    resources: TaskResource[] | null;
  }[];
}

const STATUSES: PlanStatus[] = ["to_learn", "in_progress", "mastered"];

export async function getLearningPlans(): Promise<LearningPlan[]> {
  const rows = await fetchPlanRows();
  return mapPlanRows(rows);
}

/**
 * One-fetch plan+stats read for pages that need both — avoids the duplicate
 * auth/query round trips of calling getLearningPlans() + getPlanStats()
 * separately (each of those re-fetches rows).
 */
export async function getPlansWithStats(): Promise<{
  plans: LearningPlan[];
  stats: PlanStats;
}> {
  // computeStats reads Date.now() (streak window, weekly completion) — these
  // stats are per-request user data, so escape the static shell explicitly.
  // During a real request io() resolves immediately.
  await io();
  const rows = await fetchPlanRows();
  const plans = mapPlanRows(rows);
  return { plans, stats: computeStats(plans) };
}

function mapPlanRows(rows: PlanRow[] | null): LearningPlan[] {
  return (rows ?? []).map((row): LearningPlan => {
    const tasks = (row.checklist_tasks ?? [])
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((t) => ({
        id: t.id,
        planId: row.id,
        title: t.title,
        notes: t.notes,
        isCompleted: t.is_completed,
        position: t.position,
        completedAt: t.completed_at,
        // Migration 0004 may not be applied yet — missing resources render
        // the step without links (unchanged pre-migration behavior).
        resources: t.resources ?? null,
      }));

    // Reconcile status with the persisted task rows: past races could leave
    // learning_plans.status out of sync (all checked but status lagging).
    // Task state is the source of truth for column placement.
    const done = tasks.filter((t) => t.isCompleted).length;
    const derived: PlanStatus =
      tasks.length === 0 || done === 0
        ? "to_learn"
        : done === tasks.length
          ? "mastered"
          : "in_progress";
    const persisted = STATUSES.includes(row.status as PlanStatus)
      ? (row.status as PlanStatus)
      : "to_learn";
    // Mastered is sticky — a mastered plan stays mastered even if tasks are
    // later unchecked (matches the UI behavior).
    const status = persisted === "mastered" ? "mastered" : derived;
    // The archive sorts by when the plan was finished: the last task's
    // completion time (null when unknown — old rows pre-migration 0003).
    const completedTimes = tasks
      .filter((t) => t.isCompleted && t.completedAt)
      .map((t) => t.completedAt!);
    const masteredAt =
      status === "mastered" && completedTimes.length > 0
        ? completedTimes.sort().slice(-1)[0]
        : undefined;

    return {
      id: row.id,
      feedItemId: row.feed_item_id,
      topic: row.topic,
      goal: row.goal,
      status,
      isFocus: row.is_focus ?? false,
      // The real linked source title resolves from feed_item_id via
      // sourceRefFor in the hub.
      sourceLabel: row.feed_item_id ? "From Tech Radar" : "Custom Topic",
      domains: [],
      tags: [],
      notes: row.notes,
      masteredAt,
      tasks,
    };
  });
}

/**
 * Plans are private (RLS), so this must use the cookie-backed SSR client.
 * Anonymous visitors resolve to null → empty plans.
 */
async function fetchPlanRows(): Promise<PlanRow[] | null> {
  const user = await getAuthUser();
  if (!user) return null;

  const supabase = await createServerClient();

  const select = (withExtras: boolean) =>
    `id, topic, goal, status, is_focus, feed_item_id, notes, created_at,
     checklist_tasks ( id, title, notes, is_completed, position${
       withExtras ? ", completed_at, resources" : ""
     } )`;

  let { data, error } = await supabase
    .from("learning_plans")
    .select(select(true))
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  // Migration 0003/0004 (completed_at, resources) may not be applied yet —
  // degrade to null timestamps/links instead of blanking the whole board.
  if (
    error?.message?.includes("completed_at") ||
    error?.message?.includes("resources")
  ) {
    ({ data, error } = await supabase
      .from("learning_plans")
      .select(select(false))
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }));
    if (!error && data) {
      for (const row of data as unknown as PlanRow[]) {
        for (const task of row.checklist_tasks ?? []) {
          task.completed_at = null;
          task.resources = null;
        }
      }
    }
  }

  if (error || !data) return null;
  return data as unknown as PlanRow[];
}

export async function getPlanStats(): Promise<PlanStats> {
  return computeStats(await getLearningPlans());
}

const WEEK_MS = 7 * 24 * 3600 * 1000;

/**
 * Weekly completion = tasks completed in the last 7 days relative to the
 * work available that week (completed-in-window + still-unfinished tasks on
 * non-mastered plans). Time-based, so mastering a plan never resets it.
 */
function computeStats(plans: LearningPlan[]): PlanStats {
  const mastered = plans.filter((p) => p.status === "mastered").length;

  const now = Date.now();
  const doneThisWeek = plans.flatMap((p) => p.tasks).filter(
    (t) =>
      t.completedAt && now - new Date(t.completedAt).getTime() <= WEEK_MS,
  ).length;
  const openTasks = plans
    .filter((p) => p.status !== "mastered")
    .flatMap((p) => p.tasks)
    .filter((t) => !t.isCompleted).length;
  const weeklyTotal = doneThisWeek + openTasks;

  return {
    topicsMastered: mastered,
    streakDays: computeStreak(plans, now),
    weeklyCompletionPct:
      weeklyTotal === 0 ? 0 : Math.round((doneThisWeek / weeklyTotal) * 100),
    weeklyStepsDone: doneThisWeek,
    weeklyStepsTotal: weeklyTotal,
  };
}

export async function getPlanCount(): Promise<number> {
  const plans = await getLearningPlans();
  return plans.filter((p) => p.status !== "mastered").length;
}

/** Streak = consecutive days (back from today) with a completed task. */
function computeStreak(plans: LearningPlan[], now: number): number {
  const dayKeys = new Set(
    plans
      .flatMap((p) => p.tasks)
      .filter((t) => t.completedAt)
      .map((t) => new Date(t.completedAt!).toISOString().slice(0, 10)),
  );
  if (dayKeys.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(now);
  for (;;) {
    // Day keys are UTC-based; server local time is acceptable for MVP stats.
    const key = cursor.toISOString().slice(0, 10);
    if (!dayKeys.has(key)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
