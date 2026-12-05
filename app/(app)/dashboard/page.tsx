import { Suspense } from "react";

import { Dashboard, type DashboardData } from "@/components/dashboard/dashboard";
import { getFeedItems } from "@/lib/queries/feed";
import { getLearningPlans, getPlanStats } from "@/lib/queries/plans";
import { getCurrentUser } from "@/lib/queries/user";

async function DashboardContent() {
  const [user, plans, stats, feedItems] = await Promise.all([
    getCurrentUser(),
    getLearningPlans(),
    getPlanStats(),
    getFeedItems(),
  ]);

  const ongoing = plans.filter((p) => p.status !== "mastered");
  const focusFirst = [...ongoing].sort(
    (a, b) => Number(b.isFocus) - Number(a.isFocus),
  );

  // Mock recommendations: reuse feed items not already in a plan, with
  // reason labels matching the design. Will become a real query later.
  const recommendations = feedItems
    .filter((item) => !item.addedToPlan)
    .slice(0, 3)
    .map((item, i) => ({
      reason: [
        "Because you're learning #LLMs",
        "Matches your #DevOps stack",
        "Recommended for Balance",
      ][i],
      item,
    }));

  const data: DashboardData = {
    userName: user?.name.split(" ")[0] ?? null,
    streakDays: stats.streakDays,
    weeklyStepsDone: stats.weeklyStepsDone,
    weeklyStepsTotal: stats.weeklyStepsTotal,
    newSignalsToday: 30,
    ongoingPlans: focusFirst,
    latestNews: feedItems,
    recommendations,
  };

  return <Dashboard data={data} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <h1 className="font-display text-3xl font-bold">Welcome back</h1>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
