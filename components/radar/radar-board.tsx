"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, LoaderCircle, Search } from "lucide-react";

import { FeedCard } from "@/components/radar/feed-card";
import { DetailDrawer } from "@/components/radar/detail-drawer";
import { Input } from "@/components/ui/input";
import { useSavedItems } from "@/lib/saved-items";
import { cn } from "@/lib/utils";
import type { Domain, FeedItem } from "@/lib/types";

type SearchResultItem = Pick<
  FeedItem,
  "id" | "source" | "externalId" | "title" | "url" | "summaryBullets" | "domains" | "tags" | "publishedAt"
> & {
  starTotal?: string;
  language?: string;
  fromSearch: true;
};

const DOMAIN_FILTERS: readonly (Domain | "All")[] = [
  "All",
  "LLMs",
  "Web Dev",
  "DevOps",
  "Computer Vision",
  "Cybersecurity",
] as const;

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
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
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

  const visible = merged.slice(0, visibleCount);
  const hidden = merged.length - visible.length;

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
                  setVisibleCount(PAGE_SIZE);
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
                onClick={() => setDomain(filter)}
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
              onClick={() =>
                setSortMode((m) => (m === "newest" ? "popular" : "newest"))
              }
              aria-label={`Sorted by ${sortMode === "newest" ? "newest first" : "popularity"}. Activate to switch.`}
              className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors duration-200 hover:border-outline hover:text-on-surface"
            >
              <ArrowDownUp size={13} />
              {sortMode === "newest" ? "Newest" : "Popular"}
            </button>

          </div>
        </div>
      </header>

      {webSearching && (
        <p className="text-center text-xs text-on-surface-variant">
          Searching the web for “{query.trim()}”...
        </p>
      )}
      {webError && (
        <p className="text-center text-xs text-on-surface-variant">{webError}</p>
      )}
      {merged.length === 0 ? (
        <p className="py-16 text-center text-sm text-on-surface-variant">
          No signals match your filters.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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

          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="flex w-fit items-center gap-2 self-center rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-xs font-medium text-on-surface-variant transition-colors duration-200 hover:border-outline hover:text-on-surface"
            >
              <LoaderCircle size={13} />
              Load {Math.min(hidden, PAGE_SIZE)} more
            </button>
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
