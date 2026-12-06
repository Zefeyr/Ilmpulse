import { Suspense } from "react";

import { FeedSkeleton } from "@/components/radar/feed-skeleton";
import { RadarBoard } from "@/components/radar/radar-board";
import { getFeedItems } from "@/lib/queries/feed";

async function RadarContent() {
  const items = await getFeedItems();
  return <RadarBoard items={items} />;
}

export default function RadarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4" aria-hidden>
            <div className="h-8 w-72 animate-pulse rounded bg-surface-container-high md:w-full" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-7 w-24 animate-pulse rounded-full bg-surface-container-high"
                />
              ))}
            </div>
          </div>
          <FeedSkeleton count={8} />
        </div>
      }
    >
      <RadarContent />
    </Suspense>
  );
}
