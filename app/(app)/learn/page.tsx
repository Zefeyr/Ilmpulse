import { LearningHub } from "@/components/learn/learning-hub";
import { getLearningPlans, getPlanStats } from "@/lib/queries/plans";

export default async function LearnPage() {
  const [plans, stats] = await Promise.all([getLearningPlans(), getPlanStats()]);

  return <LearningHub plans={plans} stats={stats} />;
}
