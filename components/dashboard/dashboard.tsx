"use client";

import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Inbox,
  Lightbulb,
  Radar as RadarIcon,
  Zap,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { WeeklyNews as WeeklyNewsSection } from "@/components/dashboard/weekly-news";
import { StatTile } from "@/components/dashboard/stat-tile";
import { KIND_META, KIND_OF, SOURCE_LABEL } from "@/components/radar/kind-meta";
import { useSavedItems } from "@/lib/saved-items";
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

export function Dashboard({
  data,
  topWeekly,
}: {
  data: DashboardData;
  topWeekly: FeedItem[];
}) {
  const revealRef = useScrollReveal<HTMLDivElement>();
  const weeklyPct =
    data.weeklyStepsTotal === 0
      ? 0
      : Math.round((data.weeklyStepsDone / data.weeklyStepsTotal) * 100);

  return (
    <div ref={revealRef} className="flex flex-col gap-8">
      {/* Greeting + stats row */}
      <div className="flex flex-col gap-4">
        {data.userName && (
          <h1 className="anim-enter font-display text-2xl font-bold text-on-surface">
            Welcome back, {data.userName}
          </h1>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="anim-enter" style={{ animationDelay: "80ms" }}>
            <StatTile
              icon={<Zap size={18} className="text-primary" />}
              label="Learning Streak"
              value={`${data.streakDays} Day${data.streakDays === 1 ? "" : "s"}`}
              valueClassName="text-primary"
              hint="Consecutive days with at least one completed step"
            />
          </div>
          <div className="anim-enter" style={{ animationDelay: "140ms" }}>
            <StatTile
              icon={
                <span className="font-mono text-xs text-secondary">
                  {data.weeklyStepsDone}/{data.weeklyStepsTotal}
                </span>
              }
              label="Weekly Completion"
              value={`${weeklyPct}%`}
              valueClassName="text-secondary"
              hint="Click to open your learning board"
              onClick={() => (window.location.href = "/learn")}
            >
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                <div
                  className="h-full rounded-full bg-secondary"
                  style={{ width: `${weeklyPct}%` }}
                />
              </div>
            </StatTile>
          </div>
          <div className="anim-enter" style={{ animationDelay: "200ms" }}>
            <StatTile
              icon={<RadarIcon size={18} className="text-secondary" />}
              label="New Signals Today"
              value={String(data.newSignalsToday)}
              hint="Click to browse the Tech Radar"
              onClick={() => (window.location.href = "/radar")}
            />
          </div>
        </div>
      </div>

      {/* Hero: the week's top signals, AI-ranked */}
      <WeeklyNewsSection items={topWeekly} />

      {/* Ongoing Learning */}
      <div className="anim-enter xl:col-span-3" style={{ animationDelay: "80ms" }}>
        <OngoingPlans plans={data.ongoingPlans} />
      </div>

      {/* Bottom row: Latest News + You Might Like */}
      <div className="grid gap-8 xl:grid-cols-3">
        <div className="anim-enter xl:col-span-2" style={{ animationDelay: "120ms" }}>
          <LatestNews items={data.latestNews} />
        </div>
        <div className="anim-enter" style={{ animationDelay: "160ms" }}>
          <Recommendations recommendations={data.recommendations} />
        </div>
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
    <section className="flex flex-col gap-4">
      <SectionHeader
        icon={<Lightbulb size={18} className="text-primary" />}
        title="Ongoing Learning"
        link={{ href: "/learn", label: "Open Learning Hub" }}
      />
      {plans.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-10 text-center">
          <Inbox size={24} className="text-on-surface-variant" />
          <p className="text-sm font-medium text-on-surface">
            No active plans yet
          </p>
          <p className="max-w-sm text-xs text-on-surface-variant">
            Save a paper or repo from the Tech Radar and start a suggested
            plan — your learning board will appear here.
          </p>
          <Link
            href="/radar"
            className="mt-1 flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
          >
            Browse the Tech Radar
            <ArrowRight size={12} />
          </Link>
        </div>
      ) : (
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
      )}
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

function LatestNews({ items }: { items: FeedItem[] }) {
  const { savedIds, toggleSave } = useSavedItems();

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        icon={<RadarIcon size={18} className="text-secondary" />}
        title="Latest News Feed"
        link={{ href: "/radar", label: "View All Tech Radar" }}
      />
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-10 text-center">
          <Inbox size={24} className="text-on-surface-variant" />
          <p className="text-sm font-medium text-on-surface">
            No signals yet
          </p>
          <p className="max-w-sm text-xs text-on-surface-variant">
            The AI pipeline publishes new papers, repos, and news daily —
            check back soon or browse the Tech Radar.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.slice(0, 3).map((item, i) => (
            <div
              key={item.id}
              data-reveal
              style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
            >
              <NewsRow
                item={item}
                saved={savedIds.has(item.id)}
                onToggleSave={() => toggleSave(item.id)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function NewsRow({
  item,
  saved,
  onToggleSave,
}: {
  item: FeedItem;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const kind = KIND_OF[item.source];
  const meta = KIND_META[kind];

  return (
    <article className="card-glow-blue flex h-full items-start gap-3 rounded-md border border-outline-variant bg-surface-container p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-outline hover:shadow-lg">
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
          <span className="text-muted-foreground">
            {SOURCE_LABEL[item.source]} • {item.publishedLabel}
          </span>
        </p>
        <h3 className="mt-1 truncate font-display text-sm font-bold text-on-surface">
          {item.title}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-on-surface-variant">
          {item.description ??
            item.summaryBullets?.results ??
            item.tradeOff ??
            "Open the Radar for the full breakdown."}
        </p>
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label={saved ? `Unsave ${item.title}` : `Save ${item.title}`}
        title={saved ? "Saved" : "Save News"}
        aria-pressed={saved}
        onClick={onToggleSave}
        className={cn(
          "h-9 w-9 shrink-0 rounded border-outline-variant bg-surface-container-low transition-colors duration-200 hover:border-primary/60 hover:text-primary",
          saved && "border-primary/60 text-primary",
        )}
      >
        {saved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
      </Button>
    </article>
  );
}

function Recommendations({
  recommendations,
}: {
  recommendations: DashboardData["recommendations"];
}) {
  const { savedIds, toggleSave } = useSavedItems();

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader
        icon={<SparkleIcon />}
        title="You Might Like"
      />
      <div className="flex flex-col gap-3">
        {recommendations.map(({ reason, item }, i) => {
          const isSaved = savedIds.has(item.id);
          const kind = KIND_OF[item.source];
          const meta = KIND_META[kind];
          return (
            <div
              key={item.id}
              data-reveal
              style={{ "--reveal-delay": `${i * 100}ms` } as React.CSSProperties}
            >
              <article className="card-glow-blue flex h-full flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-outline hover:shadow-lg">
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
                    onClick={() => toggleSave(item.id)}
                    aria-pressed={isSaved}
                    className={cn(
                      "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors duration-200",
                      isSaved
                        ? "bg-primary/15 text-primary"
                        : "text-secondary hover:bg-secondary-container/20",
                    )}
                  >
                    {isSaved ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                    {isSaved ? "Saved" : "Save"}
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
