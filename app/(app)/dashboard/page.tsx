import { Suspense } from "react";

import { Dashboard, type DashboardData } from "@/components/dashboard/dashboard";
import {
  getFeedItems,
  getNewSignalsToday,
  getTopWeeklyNews,
} from "@/lib/queries/feed";
import { getPlansWithStats } from "@/lib/queries/plans";
import { getSavedItemIds } from "@/lib/queries/saved-items";
import { getCurrentUser } from "@/lib/queries/user";

async function DashboardContent() {
  // Plans+stats from one combined fetch; saved ids feed the recommendations
  // filter (item.addedToPlan is never populated by the query layer).
  const [user, { plans, stats }, feedItems, newSignalsToday, topWeekly, savedIds] =
    await Promise.all([
      getCurrentUser(),
      getPlansWithStats(),
      getFeedItems(),
      getNewSignalsToday(),
      getTopWeeklyNews(4),
      getSavedItemIds(),
    ]);

  const ongoing = plans.filter((p) => p.status !== "mastered");
  const focusFirst = [...ongoing].sort(
    (a, b) => Number(b.isFocus) - Number(a.isFocus),
  );

  const savedIdSet = new Set(savedIds);
  const savedDomains = new Set(
    feedItems
      .filter((i) => savedIdSet.has(i.id))
      .flatMap((i) => i.domains),
  );

  // You Might Like: unsaved items ranked by saved-domain matches first
  // (real personalization), then AI score. New users get the popular
  // fallback ("Popular this week").
  const recommendations = [...feedItems]
    .filter((item) => !savedIdSet.has(item.id))
    .map((item) => {
      const matches = item.domains.filter((d) => savedDomains.has(d)).length;
      return { item, matches };
    })
    .sort(
      (a, b) =>
        b.matches - a.matches ||
        (b.item.aiScore ?? 0) - (a.item.aiScore ?? 0),
    )
    .slice(0, 3)
    .map(({ item, matches }) => ({
      reason:
        matches > 0
          ? `Because you saved ${matches} ${item.domains.find((d) => savedDomains.has(d))} item${matches === 1 ? "" : "s"}`
          : "Popular this week",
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

  return <Dashboard data={data} topWeekly={topWeekly} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-hidden>
      <div className="flex flex-col gap-2">
        <div className="h-9 w-72 animate-pulse rounded bg-surface-container-high" />
        <div className="h-4 w-96 animate-pulse rounded bg-surface-container-high" />
      </div>
      <div className="h-64 animate-pulse rounded-md border border-outline-variant bg-surface-container" />
      <div className="grid gap-8 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <div className="h-6 w-48 animate-pulse rounded bg-surface-container-high" />
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-md border border-outline-variant bg-surface-container"
              />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="h-6 w-40 animate-pulse rounded bg-surface-container-high" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-md border border-outline-variant bg-surface-container"
            />
          ))}
        </div>
      </div>
      <div className="grid gap-8 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <div className="h-6 w-44 animate-pulse rounded bg-surface-container-high" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-md border border-outline-variant bg-surface-container"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-md border border-outline-variant bg-surface-container" />
      </div>
    </div>
  );
}
