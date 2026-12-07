"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, LoaderCircle, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSavedItems } from "@/lib/saved-items";
import { cn } from "@/lib/utils";
import type { TaskResource } from "@/lib/types";

export interface SuggestedStep {
  title: string;
  resources: TaskResource[];
}

export interface SuggestedPlan {
  /** Stable id derives from the domain, so started/dismissed survive re-renders. */
  id: string;
  domain: string;
  reason: string;
  roadmap: SuggestedStep[];
}

const MAX_SUGGESTIONS = 2;

/**
 * Session-level memo of generation results per domain: navigating away from
 * /learn and back remounts this component, which must not re-fire the
 * multi-second model call for an already-generated domain. Regeneration is
 * the Retry button's job — it bypasses the cache.
 */
const generatedCache = new Map<string, SuggestedStep[]>();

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
    Record<string, SuggestedStep[] | null | undefined>
  >({});
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  // Tracks domains whose generation already started, so the transient
  // empty→loaded churn of the saved-items provider can't re-trigger or
  // unmount cards mid-generation (the "flash then vanish" bug).
  const attemptedRef = useRef<Set<string>>(new Set());
  // Cards the user just started: acknowledged ("On Your Board") briefly,
  // then faded out — visible feedback instead of an instant vanish.
  const [confirmed, setConfirmed] = useState<Set<string>>(new Set());
  const [fading, setFading] = useState<Set<string>>(new Set());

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

  // Generate each domain's roadmap once per session, keyed on a stable
  // string of the domain list so provider churn doesn't re-fire or cancel
  // requests. Remounts resolve from the module-level cache instantly.
  const domainKey = topDomains.map((d) => d.domain).join("|");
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
      .then((data: { steps?: SuggestedStep[] }) => {
        const steps = Array.isArray(data.steps) ? data.steps : [];
        if (steps.length > 0) generatedCache.set(domain, steps);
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
    if (!domainKey) return;
    for (const domain of domainKey.split("|")) {
      if (attemptedRef.current.has(domain)) continue;
      attemptedRef.current.add(domain);
      const cached = generatedCache.get(domain);
      if (cached) {
        setRoadmaps((prev) => ({ ...prev, [`sugg-${domain}`]: cached }));
      } else {
        generate(domain);
      }
    }
  }, [domainKey]);

  // Keep roadmaps of attempted domains even if their domain leaves
  // topDomains temporarily (provider churn) — cards stay put. Started
  // cards stay visible in their confirmation state until faded out.
  // Dedupe-authoritative: started/active domains can never render here
  // regardless of state timing.
  const suggestions = Object.entries(roadmaps)
    .filter(
      ([id]) => !dismissed.has(id) && (!fading.has(id) || confirmed.has(id)),
    )
    .map(([id, roadmap]) => {
      const domain = id.replace(/^sugg-/, "");
      const saves =
        savedItems.flatMap((i) => i.domains).filter((d) => d === domain)
          .length || 1;
      return {
        id,
        domain,
        reason: `Because you saved ${saves} ${domain} item${saves === 1 ? "" : "s"}`,
        roadmap,
      };
    })
    .filter(
      (s) =>
        s.roadmap !== undefined &&
        !startedDomains.has(s.domain) &&
        !activeDomains.has(s.domain),
    ) as SuggestedPlan[];

  const generating = Object.values(roadmaps).some((r) => r === null);
  const confirming = [...confirmed].filter((id) => !fading.has(id));

  // Stay mounted while anything is generating — hiding mid-generation is
  // what caused the flash-then-vanish behavior.
  if (savedItems.length === 0 && !generating) {
    return null;
  }
  if (!generating && suggestions.length === 0 && confirming.length === 0) {
    return null;
  }

  const handleStart = (suggestion: SuggestedPlan) => {
    const id = suggestion.id;
    setConfirmed((prev) => new Set(prev).add(id));
    onStart(suggestion);
    // Acknowledge, then fade the card away and drop its roadmap — without
    // removing the roadmap entry the filter would re-admit the started card
    // once confirmed/fading flags cleared.
    window.setTimeout(() => {
      setFading((prev) => new Set(prev).add(id));
      window.setTimeout(() => {
        setRoadmaps((prev) => {
          const rest = { ...prev };
          delete rest[id];
          return rest;
        });
        setConfirmed((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        setFading((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, 600);
    }, 1500);
  };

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
          const isConfirmed = confirmed.has(suggestion.id);
          const isFading = fading.has(suggestion.id);
          return (
            <article
              key={suggestion.id}
              className={cn(
                "card-glow flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5 transition-all duration-500 hover:border-outline",
                isConfirmed && "ring-1 ring-primary border-primary/60",
                isFading && "opacity-0",
              )}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {suggestion.reason}
                </span>
                {!isConfirmed && (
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
                )}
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
                      {step.title}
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
                variant={isConfirmed ? "outline" : "default"}
                disabled={isGenerating || !suggestion.roadmap || isConfirmed}
                onClick={() =>
                  suggestion.roadmap && handleStart(suggestion as SuggestedPlan)
                }
                className={cn(
                  "mt-auto w-fit gap-1.5",
                  isConfirmed &&
                    "border-primary/60 bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary",
                )}
              >
                {isConfirmed && <Check size={13} />}
                {isConfirmed ? "On Your Board" : "Start Learning Plan"}
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
