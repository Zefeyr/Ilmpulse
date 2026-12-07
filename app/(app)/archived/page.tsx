import { Suspense } from "react";

import { ArchiveClient } from "@/components/learn/archive-client";
import { getPlansWithStats } from "@/lib/queries/plans";
import { getCurrentUser } from "@/lib/queries/user";

export default function ArchivedPage() {
  return (
    <Suspense fallback={<ArchivedSkeleton />}>
      <ArchivedContent />
    </Suspense>
  );
}

async function ArchivedContent() {
  const { plans } = await getPlansWithStats();
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-bold">Archive</h1>
        <p className="text-sm text-on-surface-variant">
          Sign in to see the plans you have mastered.
        </p>
      </div>
    );
  }
  return <ArchiveClient plans={plans} />;
}

function ArchivedSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="h-9 w-48 animate-pulse rounded-md bg-surface-container" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-md bg-surface-container"
          />
        ))}
      </div>
    </div>
  );
}
