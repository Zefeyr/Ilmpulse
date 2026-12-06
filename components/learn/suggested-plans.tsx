"use client";

import { useMemo, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PLAN_SUGGESTIONS } from "@/lib/mocks/data";
import { useSavedItems } from "@/lib/saved-items";
import { cn } from "@/lib/utils";
import type { PlanSuggestion } from "@/lib/mocks/data";
import type { LearningPlan } from "@/lib/types";

/**
 * Rules-based personalization mock: ranks the suggestion catalog against the
 * domains of items saved from the Tech Radar. Swapping in the AI endpoint
 * later only changes `getSuggestions` — the card UI stays identical.
 */
function getSuggestions(
  savedDomains: string[],
): { suggestion: PlanSuggestion; reason: string; saves: number }[] {
  const ranked = PLAN_SUGGESTIONS.map((suggestion) => {
    const saves = savedDomains.filter((d) => d === suggestion.domain).length;
    return { suggestion, saves };
  })
    .filter(({ saves }) => saves > 0)
    .sort((a, b) => b.saves - a.saves)
    .slice(0, 3);

  return ranked.map(({ suggestion, saves }) => ({
    suggestion,
    reason: `Because you saved ${saves} ${suggestion.domain} item${saves === 1 ? "" : "s"}`,
    saves,
  }));
}

export function SuggestedPlans({
  onStart,
}: {
  onStart: (suggestion: PlanSuggestion) => void;
}) {
  const { savedItems } = useSavedItems();
  const [started, setStarted] = useState<Set<string>>(new Set());
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const savedDomains = useMemo(
    () => savedItems.flatMap((item) => item.domains),
    [savedItems],
  );
  const suggestions = getSuggestions(savedDomains).filter(
    ({ suggestion }) => !dismissed.has(suggestion.id),
  );

  const handleStart = (suggestion: PlanSuggestion) => {
    onStart(suggestion);
    setStarted((prev) => new Set(prev).add(suggestion.id));
  };

  if (suggestions.length === 0) return null;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
        <Sparkles size={18} className="text-primary" />
        Suggested Learning Plans
        <span className="text-xs font-medium text-on-surface-variant">
          based on your saved articles
        </span>
      </h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {suggestions.map(({ suggestion, reason }, i) => {
          const isStarted = started.has(suggestion.id);
          return (
            <article
              key={suggestion.id}
              className="card-glow flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5 transition-colors duration-300 hover:border-outline"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {reason}
                </span>
                {!isStarted && (
                  <button
                    type="button"
                    aria-label={`Dismiss ${suggestion.topic}`}
                    onClick={() =>
                      setDismissed(
                        (prev) => new Set(prev).add(suggestion.id),
                      )
                    }
                    className="text-on-surface-variant transition-colors hover:text-on-surface"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              <h3 className="font-display text-base font-bold text-on-surface">
                {suggestion.topic}
              </h3>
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
              <Button
                size="sm"
                variant={isStarted ? "outline" : "default"}
                disabled={isStarted}
                onClick={() => handleStart(suggestion)}
                className={cn(
                  "mt-auto w-fit gap-1.5",
                  isStarted &&
                    "border-primary/60 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
                )}
              >
                {isStarted && <Check size={13} />}
                {isStarted
                  ? "On Your Board"
                  : `Start Learning Plan`}
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
