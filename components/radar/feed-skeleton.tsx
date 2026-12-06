import { cn } from "@/lib/utils";

/** Card-shaped pulsing placeholder shown while the feed streams in. */
export function FeedSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      aria-hidden
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5"
        >
          <div className="flex items-center justify-between">
            <SkeletonLine className="h-3 w-28" />
            <SkeletonLine className="h-7 w-7 rounded" />
          </div>
          <SkeletonLine className="h-5 w-4/5" />
          <SkeletonLine className="h-3 w-1/3" />
          <SkeletonLine className="h-16 w-full rounded" />
          <div className="flex gap-2">
            <SkeletonLine className="h-5 w-14 rounded-full" />
            <SkeletonLine className="h-5 w-14 rounded-full" />
          </div>
          <SkeletonLine className="mt-auto h-9 w-full rounded" />
        </div>
      ))}
    </div>
  );
}

function SkeletonLine({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded bg-surface-container-highest",
        className,
      )}
    />
  );
}
