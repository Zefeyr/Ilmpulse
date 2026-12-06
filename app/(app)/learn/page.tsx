import { Suspense } from "react";

import { LearningHub } from "@/components/learn/learning-hub";
import { getFeedItems } from "@/lib/queries/feed";
import { getLearningPlans, getPlanStats } from "@/lib/queries/plans";
import { MOCK_LEARNING_PLANS, MOCK_PLAN_STATS } from "@/lib/mocks/data";
import type { LearningPlan, PlanStats } from "@/lib/types";

/**
 * Plans/stats read cookies-backed auth (RLS-private), which must not block
 * prerender — streamed inside Suspense; anonymous users get the mock demo
 * data while the shell paints.
 */
async function PlanData(props: {
  children: (p: { plans: LearningPlan[]; stats: PlanStats }) => React.ReactNode;
}) {
  const [plans, stats] = await Promise.all([
    getLearningPlans(),
    getPlanStats(),
  ]);
  return props.children({ plans, stats });
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <LearningHub
          plans={MOCK_LEARNING_PLANS}
          stats={MOCK_PLAN_STATS}
          feedItems={[]}
        />
      }
    >
      <PlanData>
        {({ plans, stats }) => <LearnContent plans={plans} stats={stats} />}
      </PlanData>
    </Suspense>
  );
}

async function LearnContent({
  plans,
  stats,
}: {
  plans: LearningPlan[];
  stats: PlanStats;
}) {
  const feedItems = await getFeedItems();
  return <LearningHub plans={plans} stats={stats} feedItems={feedItems} />;
}
