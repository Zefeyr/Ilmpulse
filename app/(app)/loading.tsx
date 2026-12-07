/**
 * Route-group loading boundary for every (app) page. Without a loading.tsx,
 * dynamic routes are not prefetched at all (see the prefetching guide), so
 * each sidebar click pays a synchronous server roundtrip with the old page
 * frozen. This boundary makes the dynamic pages prefetchable in production
 * and shows an instant neutral skeleton while the per-request (cookie-dynamic)
 * content streams in.
 */
export default function Loading() {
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
            className="h-24 animate-pulse rounded-md border border-outline-variant bg-surface-container"
          />
        ))}
      </div>
      <div className="h-48 animate-pulse rounded-md border border-outline-variant bg-surface-container" />
    </div>
  );
}
