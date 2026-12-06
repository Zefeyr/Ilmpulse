import { Suspense } from "react";

import { Dashboard, type DashboardData } from "@/components/dashboard/dashboard";
import { getFeedItems, getNewSignalsToday } from "@/lib/queries/feed";
import { getLearningPlans, getPlanStats } from "@/lib/queries/plans";
import { getCurrentUser } from "@/lib/queries/user";

async function DashboardContent() {
  const [user, plans, stats, feedItems, newSignalsToday] = await Promise.all([
    getCurrentUser(),
    getLearningPlans(),
    getPlanStats(),
    getFeedItems(),
    getNewSignalsToday(),
  ]);

  const ongoing = plans.filter((p) => p.status !== "mastered");
  const focusFirst = [...ongoing].sort(
    (a, b) => Number(b.isFocus) - Number(a.isFocus),
  );

  // Recommendations: highest AI-scored feed items not already saved, with
  // honest reason labels derived from the item's own domains.
  const recommendations = [...feedItems]
    .filter((item) => !item.addedToPlan)
    .sort((a, b) => (b.aiScore ?? 0) - (a.aiScore ?? 0))
    .slice(0, 3)
    .map((item) => ({
      reason:
        item.domains.length > 0
          ? `Top-rated in #${item.domains[0].replace(/\s+/g, "")}`
          : "New in your feed",
      item,
    }));

  const data: DashboardData = {
    userName: user?.name.split(" ")[0] ?? null,
    streakDays: stats.streakDays,
    weeklyStepsDone: stats.weeklyStepsDone,
    weeklyStepsTotal: stats.weeklyStepsTotal,
    newSignalsToday,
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
