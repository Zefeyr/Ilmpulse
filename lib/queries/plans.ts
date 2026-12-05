// Learning plan queries. Mock-backed until the backend lands — swap bodies
// for Supabase calls here without touching the UI.

import { MOCK_LEARNING_PLANS, MOCK_PLAN_STATS } from "@/lib/mocks/data";
import type { LearningPlan, PlanStats } from "@/lib/types";

export async function getLearningPlans(): Promise<LearningPlan[]> {
  return MOCK_LEARNING_PLANS;
}

export async function getPlanStats(): Promise<PlanStats> {
  return MOCK_PLAN_STATS;
}

export async function getPlanCount(): Promise<number> {
  const plans = await getLearningPlans();
  return plans.filter((p) => p.status !== "mastered").length;
}
