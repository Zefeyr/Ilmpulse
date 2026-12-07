import { Suspense } from "react";

import { LearningHub } from "@/components/learn/learning-hub";
import { getFeedItems } from "@/lib/queries/feed";
import { getPlansWithStats } from "@/lib/queries/plans";
import { getCurrentUser } from "@/lib/queries/user";

/**
 * Plans/stats read cookie-backed auth (RLS-private), which must not block
 * prerender — streamed inside Suspense. The fallback is a neutral skeleton,
 * never mock content, so users never see fabricated data before their real
 * board arrives.
 */
export default function LearnPage() {
  return (
    <Suspense fallback={<LearnSkeleton />}>
      <LearnContent />
    </Suspense>
  );
}

async function LearnContent() {
  // Single parallel round: one auth + one plan query (stats derived from the
  // same rows) alongside the cached feed read.
  const [{ plans, stats }, feedItems, user] = await Promise.all([
    getPlansWithStats(),
    getFeedItems(),
    getCurrentUser(),
  ]);
  // Keyed to the user: an identity change remounts the hub instead of
  // keeping the previous user's client-side board state.
  return (
    <LearningHub
      key={user?.email ?? "anon"}
      plans={plans}
      stats={stats}
      feedItems={feedItems}
    />
  );
}

function LearnSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <div className="flex flex-col gap-2">
        <div className="h-9 w-64 animate-pulse rounded bg-surface-container-high" />
        <div className="h-4 w-80 animate-pulse rounded bg-surface-container-high" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-[88px] animate-pulse rounded-md border border-outline-variant bg-surface-container"
          />
        ))}
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="h-8 w-44 animate-pulse rounded-full bg-surface-container-high"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="h-6 w-24 animate-pulse rounded bg-surface-container-high" />
            <div className="flex flex-col gap-4 rounded-md bg-surface-container-low p-3">
              {Array.from({ length: 2 }).map((_, j) => (
                <div
                  key={j}
                  className="h-36 animate-pulse rounded-md border border-outline-variant bg-surface-container"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
