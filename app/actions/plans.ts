"use server";

// Learning-plan writes. Every action runs through the signed-in user's own
// session so RLS enforces ownership — no service-role client here.

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import type { PlanStatus } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  id?: string;
  error?: string;
}

const STATUSES: PlanStatus[] = ["to_learn", "in_progress", "mastered"];

/**
 * Inserts a learning plan and its checklist tasks in one go.
 * Accepts the client-side LearningPlan shape (client ids are replaced by
 * database ids) and returns the persisted plan's id.
 */
export async function createPlan(
  plan: {
    topic: string;
    goal: string | null;
    feedItemId: string | null;
    status: PlanStatus;
    tasks: { title: string; position: number }[];
  },
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };

  const topic = plan.topic?.trim().slice(0, 200);
  if (!topic) return { ok: false, error: "topic required" };
  const tasks = (plan.tasks ?? [])
    .filter((t) => typeof t?.title === "string" && t.title.trim().length > 0)
    .slice(0, 10)
    .map((t, i) => ({ title: t.title.trim().slice(0, 200), position: i }));

  const { data: inserted, error } = await supabase
    .from("learning_plans")
    .insert({
      user_id: auth.user.id,
      feed_item_id: plan.feedItemId,
      topic,
      goal: plan.goal?.slice(0, 500) ?? null,
      status: STATUSES.includes(plan.status) ? plan.status : "to_learn",
    })
    .select("id")
    .single();
  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "insert failed" };
  }

  if (tasks.length > 0) {
    const { error: taskErr } = await supabase.from("checklist_tasks").insert(
      tasks.map((t) => ({
        plan_id: inserted.id,
        user_id: auth.user.id,
        title: t.title,
        position: t.position,
      })),
    );
    if (taskErr) {
      // Plan exists without tasks rather than failing the whole action;
      // the user can add tasks manually.
      return { ok: true, id: inserted.id, error: taskErr.message };
    }
  }

  revalidatePath("/learn");
  revalidatePath("/dashboard");
  return { ok: true, id: inserted.id };
}

/**
 * Persists a single task's completed state, then derives the plan status
 * from the database's own task rows (server is the authority — a client-
 * computed status can be stale under concurrent toggles).
 *
 * No revalidatePath: the client applies optimistic state and the board
 * re-renders per request (cookie-dynamic), so invalidation would only clear
 * the prefetched route shells that make navigation instant.
 */
export async function toggleTask(
  planId: string,
  taskId: string,
  isCompleted: boolean,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };

  const taskRes = await supabase
    .from("checklist_tasks")
    .update({
      is_completed: isCompleted,
      // Timestamp drives weekly-completion + streak stats.
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("user_id", auth.user.id)
    .select("id");
  if (taskRes.error) {
    return { ok: false, error: taskRes.error.message };
  }

  // Derive status from the persisted task rows, not from the client.
  const { data: tasks } = await supabase
    .from("checklist_tasks")
    .select("is_completed")
    .eq("plan_id", planId)
    .eq("user_id", auth.user.id);
  const rows = tasks ?? [];
  const done = rows.filter((t) => t.is_completed).length;
  const status: PlanStatus =
    rows.length === 0 || done === 0
      ? "to_learn"
      : done === rows.length
        ? "mastered"
        : "in_progress";

  const planRes = await supabase
    .from("learning_plans")
    .update({ status })
    .eq("id", planId)
    .eq("user_id", auth.user.id)
    .select("id");
  if (planRes.error) {
    return { ok: false, error: planRes.error.message };
  }

  return { ok: true };
}

/** Persists the plan's markdown scratchpad notes. */
export async function savePlanNotes(
  planId: string,
  notes: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };

  const { error } = await supabase
    .from("learning_plans")
    .update({ notes: notes.slice(0, 10_000) })
    .eq("id", planId)
    .eq("user_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/learn");
  return { ok: true };
}

/** Reorders... not needed for MVP — positions are set at creation. */
export async function deletePlan(planId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };
  const { error } = await supabase
    .from("learning_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", auth.user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/learn");
  revalidatePath("/dashboard");
  return { ok: true };
}
