"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownUp, Radar as RadarIcon, Search, X } from "lucide-react";

import { FeedCard } from "@/components/radar/feed-card";
import { DetailDrawer } from "@/components/radar/detail-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSavedItems } from "@/lib/saved-items";
import { cn } from "@/lib/utils";
import { DOMAINS } from "@/lib/types";
import type { Domain, FeedItem } from "@/lib/types";

type SearchResultItem = Pick<
  FeedItem,
  "id" | "source" | "externalId" | "title" | "url" | "summaryBullets" | "domains" | "tags" | "publishedAt"
> & {
  starTotal?: string;
  language?: string;
  fromSearch: true;
};

// Full shared taxonomy in stable order (see DOMAINS in lib/types.ts) — the
// pill row lists every domain so the filter set is predictable; counts come
// from real data below.
const DOMAIN_FILTERS: readonly (Domain | "All")[] = ["All", ...DOMAINS];

/** Bar color per domain for the distribution strip: the five --chart tokens
    for the original domains, tint-derived classes for the ones added with
    the expanded taxonomy (kept CSS-only, no chart library). */
const DOMAIN_CHART_COLOR: Record<Domain, string> = {
  LLMs: "bg-chart-1",
  "Web Dev": "bg-chart-2",
  DevOps: "bg-chart-3",
  "Computer Vision": "bg-chart-4",
  Cybersecurity: "bg-chart-5",
  Databases: "bg-tertiary",
  "Data Engineering": "bg-secondary",
  "Hardware & Systems": "bg-primary",
  Tooling: "bg-outline",
  "Privacy & Regulation": "bg-error",
};

type CategoryFilter = "all" | FeedItem["source"];
type SortMode = "newest" | "popular";

const CATEGORY_TABS: readonly { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "hackernews", label: "News" },
  { key: "arxiv", label: "Articles" },
  { key: "github", label: "Repos" },
] as const;

const PAGE_SIZE = 8;

/** Items published within this many hours count as "fresh". */
export const FRESHNESS_WINDOW_HOURS = 48;

export function isFresh(item: FeedItem): boolean {
  const ageMs = Date.now() - new Date(item.publishedAt).getTime();
  return ageMs < FRESHNESS_WINDOW_HOURS * 3600 * 1000;
}

/** Mock heuristic until the pipeline provides velocity signals. */
export function isHot(item: FeedItem): boolean {
  if (
    item.starVelocity &&
    /(\+?[2-9]\d{2}|1(\.\d+)?k)\s*stars?\s*(this week|\/wk)/i.test(
      item.starVelocity,
    )
  ) {
    return true;
  }
  return (item.planAdds ?? 0) >= 60;
}

export function RadarBoard({ items }: { items: FeedItem[] }) {
  const [domain, setDomain] = useState<Domain | "All">("All");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FeedItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { savedIds, toggleSave } = useSavedItems();
  const [page, setPage] = useState(1);
  const feedTopRef = useRef<HTMLDivElement | null>(null);
  const [webResults, setWebResults] = useState<SearchResultItem[] | null>(null);
  const [webSearching, setWebSearching] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [promoted, setPromoted] = useState<Set<string>>(new Set());

  // Live web search: when the query is long enough, hit /api/search for
  // results beyond what's already ingested. Debounced; ephemeral.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setWebResults(null);
      setWebError(null);
      return;
    }
    setWebSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) {
          setWebResults(null);
          setWebError(res.status === 401 ? "Sign in to search beyond your feed." : "Search unavailable.");
        } else {
          const data = (await res.json()) as { items?: SearchResultItem[] };
          setWebResults(data.items ?? []);
          setWebError(null);
        }
      } catch {
        setWebResults(null);
        setWebError("Search unavailable.");
      } finally {
        setWebSearching(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [query]);

  // A new search (query or arriving web results) starts a fresh result set.
  useEffect(() => {
    setPage(1);
  }, [query, webResults]);

  // Global counts — computed from all items so the numbers stay rock-stable
  // no matter which domain/search filters are active. The grid still filters.
  const tabCounts = useMemo(() => {
    return {
      all: items.length,
      hackernews: items.filter((i) => i.source === "hackernews").length,
      arxiv: items.filter((i) => i.source === "arxiv").length,
      github: items.filter((i) => i.source === "github").length,
    } satisfies Record<CategoryFilter, number>;
  }, [items]);

  // Per-domain counts within the active category tab (an item with 2 domains
  // counts toward both). Category is the only input — search and the selected
  // domain never change these numbers.
  const domainCounts = useMemo(() => {
    const subset = items.filter(
      (i) => category === "all" || i.source === category,
    );
    const counts = new Map<Domain, number>();
    for (const item of subset) {
      for (const d of item.domains) {
        counts.set(d, (counts.get(d) ?? 0) + 1);
      }
    }
    return { counts, subsetTotal: subset.length };
  }, [items, category]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      const inCategory = category === "all" || item.source === category;
      const inDomain = domain === "All" || item.domains.includes(domain);
      const inQuery =
        q === "" ||
        item.title.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return inCategory && inDomain && inQuery;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "popular") {
        // AI relevance score drives "popular" when present (summarized
        // items); unscored items fall back to 0 so they sink naturally.
        const scoreOf = (i: FeedItem) => i.aiScore ?? 0;
        const diff = scoreOf(b) - scoreOf(a);
        if (diff !== 0) return diff;
        return (b.planAdds ?? 0) - (a.planAdds ?? 0);
      }
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    });
  }, [items, domain, category, sortMode, query]);

  // Merge live web results with feed results, dropping duplicate titles.
  const merged = useMemo(() => {
    if (!webResults || webResults.length === 0) return filtered;
    const norm = (t: string) =>
      t.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
    const feedKeys = new Set(filtered.map((i) => norm(i.title)));
    const extras: FeedItem[] = webResults
      .filter((w) => !feedKeys.has(norm(w.title)))
      .map((w) => ({
        id: w.id,
        source: w.source,
        externalId: w.externalId,
        title: w.title,
        url: w.url,
        kind: w.source === "arxiv" ? "paper" : w.source === "github" ? "repo" : "architecture",
        summaryBullets: w.summaryBullets,
        domains: w.domains,
        tags: w.tags,
        publishedAt: w.publishedAt,
        publishedLabel: "web result",
        addedToPlan: false,
        starTotal: w.starTotal,
        language: w.language,
      }));
    return [...filtered, ...extras];
  }, [filtered, webResults]);

  const handleOpenDetail = (item: FeedItem) => {
    setSelected(item);
    setDrawerOpen(true);
  };

  const handleTogglePlan = (item: FeedItem) => {
    // Web results have no DB row yet: promote first, then save against the
    // real feed_items id. Feed items save directly as before.
    if (item.publishedLabel === "web result") {
      void promoteAndSave(item);
    } else {
      toggleSave(item.id);
    }
    if (selected?.id === item.id) {
      setSelected({ ...item, addedToPlan: !item.addedToPlan });
    }
  };

  const promoteAndSave = async (item: FeedItem) => {
    // Optimistic: mark saved immediately; reconcile once persisted.
    setPromoted((prev) => new Set(prev).add(`${item.source}::${item.externalId}`));
    try {
      const res = await fetch("/api/save-searched-item", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item: {
            source: item.source,
            externalId: item.externalId,
            title: item.title,
            url: item.url,
            content: item.summaryBullets?.problem ?? "",
            domains: item.domains,
            tags: item.tags,
            publishedAt: item.publishedAt,
            language: item.language,
          },
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // The promoted row now has a stable DB id — save it through the
      // regular path so the bookmark is consistent across pages.
      const data = (await res.json()) as { id?: string };
      if (data.id) {
        toggleSave(data.id);
      }
    } catch {
      setPromoted((prev) => {
        const next = new Set(prev);
        next.delete(`${item.source}::${item.externalId}`);
        return next;
      });
    }
  };

  // Numbered pagination over the merged list; clamped so a shrinking list
  // (filters/search) can never leave the user on an empty page.
  const totalPages = Math.max(1, Math.ceil(merged.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = merged.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const goToPage = (p: number) => {
    const next = Math.min(Math.max(1, p), totalPages);
    setPage(next);
    feedTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** Compact page list: 1 … around-current … last (max 7 entries). */
  const pageList = (current: number, total: number): (number | "…")[] => {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = new Set<number>([1, total, current - 1, current, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const list: (number | "…")[] = [];
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) list.push("…");
      list.push(p);
      prev = p;
    }
    return list;
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="anim-enter flex flex-col gap-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">
              Explore What&apos;s Trending in Tech.
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Stay on top of the latest technology developments, emerging innovations, and industry breakthroughs — all in one place.
            </p>

          </div>
          <div className="relative w-full shrink-0 md:w-72">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search papers, repos, tags..."
              className="border-outline-variant bg-surface-container pl-9 text-on-surface placeholder:text-muted-foreground focus-visible:ring-ring"
              aria-label="Search the feed"
            />
          </div>
        </div>

        {/* Category tabs */}
        <div
          className="anim-enter flex flex-wrap items-center gap-2"
          style={{ animationDelay: "80ms" }}
          role="tablist"
          aria-label="Feed category"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.key;
            const count = tabCounts[tab.key];
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCategory(tab.key);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200",
                  active
                    ? "border-secondary bg-secondary-container/30 text-secondary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-on-surface",
                )}
              >
                {tab.label}
                <span className="ml-1.5 font-mono opacity-70">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Domain pills + sort */}
        <div
          className="anim-enter flex flex-wrap items-center gap-2"
          style={{ animationDelay: "120ms" }}
        >
          {DOMAIN_FILTERS.map((filter) => {
            const active = domain === filter;
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setDomain(filter);
                  setPage(1);
                }}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-200",
                  active
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-on-surface",
                )}
              >
                {filter === "All" ? "Domain: All" : filter}
                <span className="ml-1.5 font-mono opacity-70">
                  {filter === "All"
                    ? domainCounts.subsetTotal
                    : domainCounts.counts.get(filter) ?? 0}
                </span>
              </button>
            );
          })}

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSortMode((m) => (m === "newest" ? "popular" : "newest"));
                setPage(1);
              }}
              aria-label={`Sorted by ${sortMode === "newest" ? "newest first" : "popularity"}. Activate to switch.`}
              className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors duration-200 hover:border-outline hover:text-on-surface"
            >
              <ArrowDownUp size={13} />
              {sortMode === "newest" ? "Newest" : "Popular"}
            </button>

          </div>
        </div>
      </header>

      {/* Domain distribution strip: share of items per domain in the active
          category. Clicking a segment applies that domain filter. */}
      {domainCounts.subsetTotal > 0 && (
        <div
          className="anim-enter flex flex-col gap-2"
          style={{ animationDelay: "160ms" }}
        >
          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-surface-container-high"
            role="img"
            aria-label="Signal distribution across domains"
          >
            {DOMAIN_FILTERS.filter((f): f is Domain => f !== "All").map((d) => {
              const count = domainCounts.counts.get(d) ?? 0;
              if (count === 0) return null;
              const pct = (count / domainCounts.subsetTotal) * 100;
              return (
                <button
                  key={d}
                  type="button"
                  title={`${d}: ${count} signal${count === 1 ? "" : "s"}`}
                  aria-label={`Filter by ${d} (${count} signals)`}
                  onClick={() => {
                    setDomain(d);
                    setPage(1);
                  }}
                  style={{ width: `${pct}%` }}
                  className={cn(
                    "h-full min-w-[2%] transition-all duration-300",
                    DOMAIN_CHART_COLOR[d],
                    domain === d
                      ? "opacity-100 ring-1 ring-inset ring-on-surface/40"
                      : "opacity-80 hover:opacity-100",
                  )}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {DOMAIN_FILTERS.filter((f): f is Domain => f !== "All").map((d) => {
              const count = domainCounts.counts.get(d) ?? 0;
              if (count === 0) return null;
              return (
                <span
                  key={d}
                  className="flex items-center gap-1.5 text-[11px] text-on-surface-variant"
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      DOMAIN_CHART_COLOR[d],
                    )}
                  />
                  {d}
                  <span className="font-mono opacity-70">{count}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {webSearching && (
        <p className="text-center text-xs text-on-surface-variant">
          Searching the web for “{query.trim()}”...
        </p>
      )}
      {webError && (
        <p className="text-center text-xs text-on-surface-variant">{webError}</p>
      )}
      {merged.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center">
          <RadarIcon size={24} className="text-on-surface-variant" />
          <p className="text-sm font-medium text-on-surface">
            No signals match your filters
          </p>
          <p className="max-w-sm text-xs text-on-surface-variant">
            Try a broader search or clear the filters to see everything the
            pipeline has picked up.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-1 gap-1.5 border-outline-variant bg-surface-container-low text-xs text-on-surface-variant hover:border-primary/60 hover:text-primary"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setDomain("All");
              setPage(1);
            }}
          >
            <X size={13} />
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div
            ref={feedTopRef}
            className="grid scroll-mt-16 grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          >
            {visible.map((item, index) => (
              <div
                key={item.id}
                className="anim-enter h-full [&>article]:h-full"
                style={{ animationDelay: `${Math.min(index * 60, 480)}ms` }}
              >
                <FeedCard
                  item={{ ...item, addedToPlan: savedIds.has(item.id) || promoted.has(`${item.source}::${item.externalId}`) }}
                  featured={index === 0 && category === "all" && query === ""}
                  onOpenDetail={handleOpenDetail}
                  onTogglePlan={handleTogglePlan}
                />
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Feed pagination"
              className="flex items-center justify-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="flex h-8 items-center rounded-full border border-outline-variant bg-surface-container-low px-3 text-xs font-medium text-on-surface-variant transition-colors duration-200 hover:border-outline hover:text-on-surface disabled:pointer-events-none disabled:opacity-40"
              >
                Prev
              </button>
              {pageList(currentPage, totalPages).map((p, i) =>
                p === "…" ? (
                  <span
                    key={`ellipsis-${i}`}
                    className="px-1 text-xs text-on-surface-variant"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => goToPage(p)}
                    aria-current={p === currentPage ? "page" : undefined}
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full border text-xs font-mono transition-colors duration-200",
                      p === currentPage
                        ? "border-primary/60 bg-primary/10 text-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-on-surface",
                    )}
                  >
                    {p}
                  </button>
                ),
              )}
              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="flex h-8 items-center rounded-full border border-outline-variant bg-surface-container-low px-3 text-xs font-medium text-on-surface-variant transition-colors duration-200 hover:border-outline hover:text-on-surface disabled:pointer-events-none disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}

      <DetailDrawer
        item={selected ? { ...selected, addedToPlan: savedIds.has(selected.id) } : null}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onTogglePlan={handleTogglePlan}
      />
    </div>
  );
}
