"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, LoaderCircle, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSavedItems } from "@/lib/saved-items";
import { cn } from "@/lib/utils";

export interface SuggestedPlan {
  /** Stable id derives from the domain, so started/dismissed survive re-renders. */
  id: string;
  domain: string;
  reason: string;
  roadmap: string[];
}

const MAX_SUGGESTIONS = 2;

/**
 * AI-personalized suggestions: ranks the user's saved-item domains (capped,
 * so the board never floods) and generates a roadmap for each via
 * /api/generate-checklist. Cards hide on failure (e.g. API key not set);
 * started suggestions disappear from the section for the session.
 */
export function SuggestedPlans({
  startedDomains,
  activeDomains,
  onStart,
}: {
  /** Domains the user already started this session — never re-offered. */
  startedDomains: Set<string>;
  /** Domains with an active/mastered plan on the board — never re-offered. */
  activeDomains: Set<string>;
  onStart: (suggestion: SuggestedPlan) => void;
}) {
  const { savedItems } = useSavedItems();
  const [roadmaps, setRoadmaps] = useState<
    Record<string, string[] | null | undefined>
  >({});
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const topDomains = useMemo(() => {
    const counts = new Map<string, number>();
    for (const domain of savedItems.flatMap((item) => item.domains)) {
      counts.set(domain, (counts.get(domain) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([domain, saves]) => ({ domain, saves }))
      .filter(
        ({ domain }) =>
          !startedDomains.has(domain) && !activeDomains.has(domain),
      )
      .slice(0, MAX_SUGGESTIONS);
  }, [savedItems, startedDomains, activeDomains]);

  // Generate each domain's roadmap lazily, one request per domain, on mount
  // or retry. roadmap state: null = generating, undefined = failed.
  const generate = (domain: string) => {
    const id = `sugg-${domain}`;
    setRoadmaps((prev) => ({ ...prev, [id]: null }));
    fetch("/api/generate-checklist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: `Beginner-to-hands-on learning roadmap for ${domain}`,
      }),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { steps?: string[] }) => {
        const steps = Array.isArray(data.steps) ? data.steps : [];
        setRoadmaps((prev) => ({
          ...prev,
          [id]: steps.length > 0 ? steps : undefined,
        }));
      })
      .catch(() => {
        setRoadmaps((prev) => ({ ...prev, [id]: undefined }));
      });
  };

  useEffect(() => {
    for (const { domain } of topDomains) {
      // Skip domains already attempted (generating, done, or failed —
      // failed ones are retried via the Retry button). Fresh domains
      // (no entry yet) generate here.
      if (roadmaps[`sugg-${domain}`] !== undefined) continue;
      generate(domain);
    }
    // roadmaps intentionally excluded: generate once per domain set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topDomains]);

  // Failed suggestions stay visible with a retry affordance.
  const suggestions = topDomains
    .map(({ domain, saves }) => ({
      id: `sugg-${domain}`,
      domain,
      reason: `Because you saved ${saves} ${domain} item${saves === 1 ? "" : "s"}`,
      roadmap: roadmaps[`sugg-${domain}`],
    }))
    .filter((s) => !dismissed.has(s.id) && s.roadmap !== undefined);

  const generating = topDomains.some(
    ({ domain }) => roadmaps[`sugg-${domain}`] === null,
  );

  if (savedItems.length === 0 || (suggestions.length === 0 && !generating)) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
        <Sparkles size={18} className="text-primary" />
        Suggested Learning Plans
        <span className="text-xs font-medium text-on-surface-variant">
          AI-generated from your saved articles
        </span>
      </h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((suggestion, i) => {
          const isGenerating = suggestion.roadmap === null;
          return (
            <article
              key={suggestion.id}
              className="card-glow flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5 transition-colors duration-300 hover:border-outline"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {suggestion.reason}
                </span>
                <button
                  type="button"
                  aria-label={`Dismiss ${suggestion.domain} suggestion`}
                  onClick={() =>
                    setDismissed((prev) => new Set(prev).add(suggestion.id))
                  }
                  className="text-on-surface-variant transition-colors hover:text-on-surface"
                >
                  <X size={14} />
                </button>
              </div>
              <h3 className="font-display text-base font-bold text-on-surface">
                {suggestion.domain} Roadmap
              </h3>
              {isGenerating ? (
                <p className="flex items-center gap-2 text-xs text-on-surface-variant">
                  <LoaderCircle
                    size={14}
                    className="animate-spin text-primary"
                  />
                  Generating your roadmap…
                </p>
              ) : suggestion.roadmap ? (
                <ol className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
                  {suggestion.roadmap.map((step, j) => (
                    <li key={j} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[10px] text-primary">
                        {String(j + 1).padStart(2, "0")}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="flex flex-col gap-2 rounded border border-error/40 bg-error/10 px-3 py-2">
                  <p className="text-xs text-on-surface-variant">
                    Couldn&apos;t generate this roadmap. The AI service may be
                    unavailable.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-fit gap-1.5 border-outline-variant bg-transparent text-on-surface-variant hover:text-on-surface"
                    onClick={() => generate(suggestion.domain)}
                  >
                    Retry
                  </Button>
                </div>
              )}
              <Button
                size="sm"
                disabled={isGenerating || !suggestion.roadmap}
                onClick={() =>
                  suggestion.roadmap && onStart(suggestion as SuggestedPlan)
                }
                className="mt-auto w-fit gap-1.5"
              >
                <Check size={13} />
                Start Learning Plan
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
