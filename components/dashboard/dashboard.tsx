"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Lightbulb,
  Plus,
  Radar as RadarIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { KIND_META, KIND_OF } from "@/components/radar/kind-meta";
import { useScrollReveal } from "@/lib/hooks/use-scroll-reveal";
import { cn } from "@/lib/utils";
import type { FeedItem, LearningPlan } from "@/lib/types";

export interface DashboardData {
  userName: string | null;
  streakDays: number;
  weeklyStepsDone: number;
  weeklyStepsTotal: number;
  newSignalsToday: number;
  ongoingPlans: LearningPlan[];
  latestNews: FeedItem[];
  recommendations: {
    reason: string;
    item: FeedItem;
  }[];
}

export function Dashboard({ data }: { data: DashboardData }) {
  const { userName, streakDays, weeklyStepsDone, weeklyStepsTotal } = data;
  const revealRef = useScrollReveal<HTMLDivElement>();

  return (
    <div ref={revealRef} className="flex flex-col gap-8">
      <header className="anim-enter flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Welcome back{userName ? `, ${userName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            {streakDays}-day learning streak • {weeklyStepsDone}/
            {weeklyStepsTotal} weekly steps done • {data.newSignalsToday} new
            signals today
          </p>
        </div>
      </header>

      {/* Top row: Ongoing Learning Plan + Workflow Ideas */}
      <div className="grid gap-8 xl:grid-cols-3">
        <div
          className="anim-enter xl:col-span-2 [&>section]:h-full"
          style={{ animationDelay: "80ms" }}
        >
          <OngoingPlans plans={data.ongoingPlans} />
        </div>
        <div className="anim-enter" style={{ animationDelay: "120ms" }}>
          <WorkflowIdeas />
        </div>
      </div>

      {/* Bottom row: Latest News + You Might Like */}
      <div className="grid gap-8 xl:grid-cols-3">
        <LatestNews items={data.latestNews} />
        <Recommendations recommendations={data.recommendations} />
      </div>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  link,
}: {
  icon: React.ReactNode;
  title: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
        {icon}
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
        >
          {link.label}
          <ArrowRight size={12} />
        </Link>
      )}
    </div>
  );
}

function OngoingPlans({ plans }: { plans: LearningPlan[] }) {
  return (
    <section className="flex flex-col gap-4 xl:col-span-2">
      <SectionHeader
        icon={<Lightbulb size={18} className="text-primary" />}
        title="Ongoing Learning"
        link={{ href: "/learn", label: "Open Learning Hub" }}
      />
      <div className="grid gap-4 md:grid-cols-2">
        {plans.slice(0, 2).map((plan, i) => (
          <div
            key={plan.id}
            className="anim-enter"
            style={{ animationDelay: `${160 + i * 80}ms` }}
          >
            <PlanSummaryCard plan={plan} />
          </div>
        ))}
      </div>
    </section>
  );
}

function PlanSummaryCard({ plan }: { plan: LearningPlan }) {
  const tasks = plan.tasks;
  const done = tasks.filter((t) => t.isCompleted).length;
  const total = tasks.length;
  const pct = total === 0 ? 100 : Math.round((done / total) * 100);
  const nextTask = tasks.find((t) => !t.isCompleted);

  return (
    <article
      className={cn(
        "flex h-full flex-col gap-3 rounded-md border bg-surface-container p-5 transition-colors duration-300",
        plan.isFocus
          ? "card-glow border-glow border-transparent"
          : "card-glow border-outline-variant hover:border-outline",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          {plan.isFocus ? "Active Focus" : "In Progress"}
        </span>
        <span className="font-mono text-xs text-on-surface-variant">
          {done}/{total} steps
        </span>
      </div>
      <h3 className="font-display text-base font-bold text-on-surface">
        {plan.topic}
      </h3>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-highest">
        <div
          className={cn(
            "h-full rounded-full",
            plan.isFocus ? "bg-primary" : "bg-secondary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {nextTask && (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-on-surface">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-outline-variant">
            <Check size={12} className="text-primary" />
          </span>
          Next: {nextTask.title}
        </label>
      )}
    </article>
  );
}

const WORKFLOW_IDEAS = [
  {
    title: "Today's 15-Min Streak Goal",
    description: "Complete 1 checklist step to extend your streak.",
    cta: "Enable",
  },
  {
    title: "Skill Balance Radar",
    description: "Your #DevOps skills are surging — add 1 #Cybersecurity item.",
    cta: "Enable",
  },
  {
    title: "Auto-Queue High Velocity",
    description: "Auto-save repos gaining +1k stars/week tagged #LLMs.",
    cta: "Enable",
  },
];

function WorkflowIdeas() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        icon={<Lightbulb size={18} className="text-tertiary" />}
        title="Workflow Ideas"
      />
      <div className="flex flex-col gap-3">
        {WORKFLOW_IDEAS.map((idea, i) => {
          const active = !!enabled[idea.title];
          return (
            <article
              key={idea.title}
              className="anim-enter flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 transition-colors duration-300 hover:border-outline"
              style={{ animationDelay: `${160 + i * 60}ms` }}
            >
              <h3 className="text-sm font-semibold text-on-surface">
                {idea.title}
              </h3>
              <p className="text-xs text-on-surface-variant">
                {idea.description}
              </p>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={active}
                onClick={() =>
                  setEnabled((prev) => ({ ...prev, [idea.title]: !active }))
                }
                className={cn(
                  "w-fit gap-1.5 border-outline-variant transition-all duration-200",
                  active
                    ? "border-primary/60 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:text-on-surface",
                )}
              >
                {active && <Check size={13} />}
                {active ? "Active" : idea.cta}
              </Button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function LatestNews({ items }: { items: FeedItem[] }) {
  return (
    <section className="flex flex-col gap-4 xl:col-span-2">
      <SectionHeader
        icon={<RadarIcon size={18} className="text-secondary" />}
        title="Latest News Feed"
        link={{ href: "/radar", label: "View All Tech Radar" }}
      />
      <div className="flex flex-col gap-3">
        {items.slice(0, 3).map((item, i) => (
          <div
            key={item.id}
            data-reveal
            style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
          >
            <NewsRow item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}

function NewsRow({ item }: { item: FeedItem }) {
  const kind = KIND_OF[item.source];
  const meta = KIND_META[kind];

  return (
    <article className="card-glow-blue flex h-full items-start gap-3 rounded-md border border-outline-variant bg-surface-container p-4 transition-colors duration-300 hover:border-outline">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xs">
          <span
            className={cn(
              "flex items-center gap-1 font-semibold",
              meta.text,
            )}
          >
            <meta.icon size={12} />
            {meta.label}
          </span>
        </p>
        <h3 className="mt-1 truncate font-display text-sm font-bold text-on-surface">
          {item.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-on-surface-variant">
          {item.summaryBullets?.results ?? item.tradeOff ?? "Trending repo — open the Radar for details."}
        </p>
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={`Add ${item.title} to learning plan`}
        className="h-9 w-9 shrink-0 rounded border-outline-variant bg-surface-container-low text-on-surface-variant transition-colors duration-200 hover:border-primary/60 hover:text-primary"
      >
        <Plus size={15} />
      </Button>
    </article>
  );
}

function Recommendations({
  recommendations,
}: {
  recommendations: DashboardData["recommendations"];
}) {
  const [added, setAdded] = useState<Record<string, boolean>>({});

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        icon={<SparkleIcon />}
        title="You Might Like"
      />
      <div className="flex flex-col gap-3">
        {recommendations.map(({ reason, item }, i) => {
          const isAdded = !!added[item.id];
          const kind = KIND_OF[item.source];
          const meta = KIND_META[kind];
          return (
            <div
              key={item.id}
              data-reveal
              style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
            >
            <article
              className="card-glow-blue flex h-full flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 transition-colors duration-300 hover:border-outline"
            >
              <span className={cn("text-xs font-medium", meta.text)}>
                {reason}
              </span>
              <h3
                className={cn(
                  "font-display text-sm font-bold",
                  meta.text,
                )}
              >
                {item.title}
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-xs text-on-surface-variant">
                  {meta.label} • {item.publishedLabel}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setAdded((prev) => ({ ...prev, [item.id]: !isAdded }))
                  }
                  className={cn(
                    "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors duration-200",
                    isAdded
                      ? "bg-primary/15 text-primary"
                      : "text-secondary hover:bg-secondary-container/20",
                  )}
                >
                  {isAdded ? <Check size={12} /> : <Plus size={12} />}
                  {isAdded ? "Added" : "Plan"}
                </button>
              </div>
            </article>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function SparkleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary" aria-hidden>
      <path d="M12 3l1.9 5.7L19.5 10l-5.6 1.9L12 17l-1.9-5.1L4.5 10l5.6-1.3L12 3z" />
    </svg>
  );
}
