"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { FeedCard } from "@/components/radar/feed-card";
import { DetailDrawer } from "@/components/radar/detail-drawer";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Domain, FeedItem } from "@/lib/types";

const DOMAIN_FILTERS: readonly (Domain | "All")[] = [
  "All",
  "LLMs",
  "Web Dev",
  "DevOps",
  "Computer Vision",
  "Cybersecurity",
] as const;

export function RadarBoard({ items }: { items: FeedItem[] }) {
  const [domain, setDomain] = useState<Domain | "All">("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FeedItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [planIds, setPlanIds] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.addedToPlan).map((i) => i.id)),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const inDomain = domain === "All" || item.domains.includes(domain);
      const inQuery =
        q === "" ||
        item.title.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q));
      return inDomain && inQuery;
    });
  }, [items, domain, query]);

  const handleOpenDetail = (item: FeedItem) => {
    setSelected(item);
    setDrawerOpen(true);
  };

  const handleTogglePlan = (item: FeedItem) => {
    setPlanIds((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.add(item.id);
      }
      return next;
    });
    if (selected?.id === item.id) {
      setSelected({ ...item, addedToPlan: !item.addedToPlan });
    }
  };

  const itemsWithPlanState = filtered.map((item) => ({
    ...item,
    addedToPlan: planIds.has(item.id),
  }));

  return (
    <div className="flex flex-col gap-6">
      <header className="anim-enter flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold">
              Tech Radar News Feed
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {filtered.length} curated signals
            </p>
          </div>
          <div className="relative w-72">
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

        <div
          className="anim-enter flex flex-wrap gap-2"
          style={{ animationDelay: "80ms" }}
          role="group"
          aria-label="Filter by domain"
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
                    ? "border-secondary bg-secondary-container/30 text-secondary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-on-surface",
                )}
              >
                {filter === "All" ? "Domain: All" : filter}
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {itemsWithPlanState.map((item, index) => (
          <div
            key={item.id}
            className="anim-enter h-full [&>article]:h-full"
            style={{ animationDelay: `${Math.min(index * 60, 480)}ms` }}
          >
            <FeedCard
              item={item}
              featured={index === 0 && domain === "All" && query === ""}
              onOpenDetail={handleOpenDetail}
              onTogglePlan={handleTogglePlan}
            />
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="py-16 text-center text-sm text-on-surface-variant">
          No signals match your filters.
        </p>
      )}

      <DetailDrawer
        item={selected ? { ...selected, addedToPlan: planIds.has(selected.id) } : null}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onTogglePlan={handleTogglePlan}
      />
    </div>
  );
}
