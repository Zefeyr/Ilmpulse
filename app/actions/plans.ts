"use server";

// Learning-plan writes. Every action runs through the signed-in user's own
// session so RLS enforces ownership — no service-role client here.


import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/queries/user";
import type { PlanStatus, TaskResource } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  id?: string;
  error?: string;
}

const STATUSES: PlanStatus[] = ["to_learn", "in_progress", "mastered"];

const RESOURCE_TYPES = new Set<string>([
  "youtube",
  "codecademy",
  "docs",
  "article",
  "website",
  "course",
  "other",
] satisfies TaskResource["type"][]);

/** Same validation as the generate-checklist route (client input is untrusted). */
function sanitizeResources(raw: unknown): TaskResource[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const resources = raw
    .filter((r): r is Record<string, unknown> => typeof r === "object" && r !== null)
    .map((r) => ({
      label: typeof r.label === "string" ? r.label.trim() : "",
      url: typeof r.url === "string" ? r.url.trim() : "",
      type:
        typeof r.type === "string" && RESOURCE_TYPES.has(r.type)
          ? (r.type as TaskResource["type"])
          : "other",
    }))
    .filter((r) => r.label.length > 0 && /^https?:\/\//.test(r.url))
    .slice(0, 3);
  return resources.length > 0 ? resources : null;
}

/**
 * Inserts a learning plan and its roadmap tasks in one go. Accepts the
 * client-side LearningPlan shape (client ids are replaced by database ids)
 * and returns the persisted plan's id.
 */
export async function createPlan(
  plan: {
    topic: string;
    goal: string | null;
    feedItemId: string | null;
    status: PlanStatus;
    tasks: {
      title: string;
      position: number;
      resources?: TaskResource[];
    }[];
  },
): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const topic = plan.topic?.trim().slice(0, 200);
  if (!topic) return { ok: false, error: "topic required" };
  const tasks = (plan.tasks ?? [])
    .filter((t) => typeof t?.title === "string" && t.title.trim().length > 0)
    .slice(0, 10)
    .map((t, i) => ({
      title: t.title.trim().slice(0, 200),
      position: i,
      resources: sanitizeResources(t.resources),
    }));

  const { data: inserted, error } = await supabase
    .from("learning_plans")
    .insert({
      user_id: user.id,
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
        user_id: user.id,
        title: t.title,
        position: t.position,
        resources: t.resources,
      })),
    );
    if (taskErr) {
      // Plan exists without tasks rather than failing the whole action;
      // the user can add tasks manually.
      return { ok: true, id: inserted.id, error: taskErr.message };
    }
  }

  // No revalidatePath: pages are cookie-dynamic (per-request) and the hub
  // applies optimistic state — immediate invalidations would only clear
  // prefetched routes and stall the next navigation.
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
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const taskRes = await supabase
    .from("checklist_tasks")
    .update({
      is_completed: isCompleted,
      // Timestamp drives weekly-completion + streak stats.
      completed_at: isCompleted ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("user_id", user.id)
    .select("id");
  if (taskRes.error) {
    return { ok: false, error: taskRes.error.message };
  }

  // Derive status from the persisted task rows, not from the client.
  const { data: tasks } = await supabase
    .from("checklist_tasks")
    .select("is_completed")
    .eq("plan_id", planId)
    .eq("user_id", user.id);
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
    .eq("user_id", user.id)
    .select("id");
  if (planRes.error) {
    return { ok: false, error: planRes.error.message };
  }

  // Mastering moves a plan into /archived — that route is a static shell,
  // so it needs explicit invalidation to stop serving a stale empty state.
  if (status === "mastered") {
    revalidatePath("/archived");
    revalidatePath("/dashboard");
  }

  return { ok: true };
}

/** Persists the plan's markdown scratchpad notes. */
export async function savePlanNotes(
  planId: string,
  notes: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const { error } = await supabase
    .from("learning_plans")
    .update({ notes: notes.slice(0, 10_000) })
    .eq("id", planId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  // No revalidatePath (see createPlan) — the drawer applies the result
  // locally and pages re-render per request.
  return { ok: true };
}

/**
 * Replaces a plan's tasks after an AI chat adjustment: deletes the old
 * checklist_tasks rows and re-inserts the new roadmap in one action.
 * Steps whose title is unchanged keep their completed state (and completed
 * timestamp), so adjustments never wipe progress.
 */
export async function updatePlanTasks(
  planId: string,
  steps: {
    title: string;
    resources?: TaskResource[];
    isCompleted?: boolean;
    completedAt?: string | null;
  }[],
): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const tasks = (steps ?? [])
    .filter((s) => typeof s?.title === "string" && s.title.trim().length > 0)
    .slice(0, 10)
    .map((s, i) => ({
      title: s.title.trim().slice(0, 200),
      position: i,
      resources: sanitizeResources(s.resources),
      is_completed: s.isCompleted ?? false,
      completed_at: s.completedAt ?? null,
    }));
  if (tasks.length === 0) return { ok: false, error: "steps required" };

  const del = await supabase
    .from("checklist_tasks")
    .delete()
    .eq("plan_id", planId)
    .eq("user_id", user.id);
  if (del.error) return { ok: false, error: del.error.message };

  const ins = await supabase.from("checklist_tasks").insert(
    tasks.map((t) => ({
      plan_id: planId,
      user_id: user.id,
      title: t.title,
      position: t.position,
      resources: t.resources,
      is_completed: t.is_completed,
      completed_at: t.completed_at,
    })),
  );
  if (ins.error) return { ok: false, error: ins.error.message };

  // No revalidatePath (see createPlan) — optimistic UI covers it.
  return { ok: true };
}

/** Renames a plan (same UPDATE pattern as savePlanNotes; RLS allows it). */
export async function renamePlan(
  planId: string,
  topic: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const trimmed = topic?.trim().slice(0, 200);
  if (!trimmed) return { ok: false, error: "topic required" };

  const { error } = await supabase
    .from("learning_plans")
    .update({ topic: trimmed })
    .eq("id", planId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  // No revalidatePath (see createPlan).
  return { ok: true };
}

/** Reorders... not needed for MVP — positions are set at creation. */
export async function deletePlan(planId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };
  const { error } = await supabase
    .from("learning_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  // No revalidatePath (see createPlan) — the card already reflects the
  // rename optimistically and pages re-render per request.
  return { ok: true };
}
