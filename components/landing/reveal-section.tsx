"use client";

import { BookOpenText, Radio, TrendingUp } from "lucide-react";

import { useScrollReveal } from "@/lib/hooks/use-scroll-reveal";

function FeatureCard({
  icon,
  title,
  description,
  delay = 0,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: number;
}) {
  return (
    <article
      data-reveal
      style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}
      className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-5 text-left transition-colors duration-300 hover:border-outline"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded bg-surface-container-high transition-transform duration-300 hover:scale-110">
        {icon}
      </span>
      <h2 className="font-display text-base font-bold text-on-surface">
        {title}
      </h2>
      <p className="text-xs leading-relaxed text-on-surface-variant">
        {description}
      </p>
    </article>
  );
}

/** Client wrapper: reveals feature cards as they scroll into view. */
export function RevealSection() {
  const ref = useScrollReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className="mx-auto grid w-full max-w-4xl gap-4 px-6 pb-24 sm:grid-cols-3"
    >
      <FeatureCard
        icon={<Radio size={18} className="text-secondary" />}
        title="Tech Radar"
        description="Daily AI-curated feed of papers, repos, and architectures — summarized into three-bullet insights."
        delay={0}
      />
      <FeatureCard
        icon={<BookOpenText size={18} className="text-primary" />}
        title="Learning Hub"
        description="One click turns any feed item into a step-by-step study checklist you can track to mastery."
        delay={120}
      />
      <FeatureCard
        icon={<TrendingUp size={18} className="text-tertiary" />}
        title="Progress & Streaks"
        description="Kanban your skills, watch completion rates climb, and keep your daily learning streak alive."
        delay={240}
      />
    </div>
  );
}
