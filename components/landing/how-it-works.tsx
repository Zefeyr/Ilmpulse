"use client";

import { BookmarkPlus, Radar, Route } from "lucide-react";

import { useScrollReveal } from "@/lib/hooks/use-scroll-reveal";

const STEPS = [
  {
    icon: Radar,
    tint: "text-secondary",
    step: "01",
    title: "Scan the Radar",
    description:
      "The AI pipeline ranks each day's papers, repos, and news into a three-bullet signal you can read in seconds.",
  },
  {
    icon: BookmarkPlus,
    tint: "text-tertiary",
    step: "02",
    title: "Save what matters",
    description:
      "Bookmark the discoveries worth your time — your vault also powers personalized plan suggestions.",
  },
  {
    icon: Route,
    tint: "text-primary",
    step: "03",
    title: "Learn the roadmap",
    description:
      "One click turns any signal into a step-by-step roadmap with sources, tracked to mastery with streaks and stats.",
  },
] as const;

const STATS = [
  { value: "Daily", label: "AI-ranked signals" },
  { value: "5 domains", label: "LLMs, Web Dev, DevOps, CV, Security" },
  { value: "1 click", label: "Signal to study roadmap" },
] as const;

function StepNode({
  step,
  icon,
  tint,
  last,
}: {
  step: string;
  icon: React.ReactNode;
  tint: string;
  last: boolean;
}) {
  return (
    <span className="relative z-[1] flex flex-col items-center">
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container font-mono text-sm font-bold ${tint}`}
      >
        {icon}
      </span>
      {!last && (
        <span
          aria-hidden
          className="absolute top-14 h-[calc(100%+1.5rem)] w-px bg-outline-variant sm:hidden"
        />
      )}
      <span className="sr-only">{step}</span>
    </span>
  );
}

/** How-it-works steps + stats band, revealed on scroll. */
export function HowItWorks() {
  const ref = useScrollReveal<HTMLDivElement>();

  return (
    <div ref={ref} className="mx-auto w-full max-w-4xl px-6 pb-24">
      <h2
        data-reveal
        className="text-center font-display text-2xl font-bold text-on-surface"
      >
        From overload to mastery in three steps
      </h2>

      <ol className="mt-10 flex flex-col gap-8 sm:gap-6">
        {STEPS.map((s, i) => (
          <li
            key={s.step}
            data-reveal
            style={{ "--reveal-delay": `${i * 120}ms` } as React.CSSProperties}
            className="flex items-start gap-4 sm:items-center"
          >
            <StepNode
              step={s.step}
              icon={<s.icon size={20} className={s.tint} />}
              tint={s.tint}
              last={i === STEPS.length - 1}
            />
            <div className="flex flex-col gap-1 pb-2">
              <h3 className="flex items-baseline gap-2 font-display text-base font-bold text-on-surface">
                <span className="font-mono text-xs text-on-surface-variant">
                  {s.step}
                </span>
                {s.title}
              </h3>
              <p className="max-w-xl text-xs leading-relaxed text-on-surface-variant">
                {s.description}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div
        data-reveal
        className="mt-14 grid grid-cols-1 gap-4 rounded-md border border-outline-variant bg-surface-container-low p-6 text-center sm:grid-cols-3"
      >
        {STATS.map((s) => (
          <div key={s.label} className="flex flex-col gap-1">
            <span className="font-display text-xl font-bold text-primary">
              {s.value}
            </span>
            <span className="text-xs text-on-surface-variant">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
