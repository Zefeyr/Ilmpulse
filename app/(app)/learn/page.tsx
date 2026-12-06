import { LearningHub } from "@/components/learn/learning-hub";
import { getFeedItems } from "@/lib/queries/feed";
import { getLearningPlans, getPlanStats } from "@/lib/queries/plans";

export default async function LearnPage() {
  const [plans, stats, feedItems] = await Promise.all([
    getLearningPlans(),
    getPlanStats(),
    getFeedItems(),
  ]);

  return <LearningHub plans={plans} stats={stats} feedItems={feedItems} />;
}
