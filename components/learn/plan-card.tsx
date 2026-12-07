"use client";

import { Code, ExternalLink, FileText, SquarePen, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LearningPlan } from "@/lib/types";

const STATUS_DOT: Record<LearningPlan["status"], string> = {
  to_learn: "bg-outline",
  in_progress: "bg-secondary",
  mastered: "bg-primary",
};

/**
 * Compact board card: title (clamped to 2 lines), status dot, progress, and
 * source label only — the roadmap itself lives in the RoadmapDialog that
 * opens on click.
 */
export function PlanCard({
  plan,
  sourceRef,
  onOpenRoadmap,
  onOpenNotes,
  onCancel,
}: {
  plan: LearningPlan;
  sourceRef?: { title: string; url: string };
  onOpenRoadmap: (plan: LearningPlan) => void;
  onOpenNotes: (plan: LearningPlan) => void;
  /** Removes the plan (client + DB via deletePlan); undefined hides the X. */
  onCancel?: (planId: string) => void;
}) {
  const tasks = plan.tasks;
  const done = tasks.filter((t) => t.isCompleted).length;
  const pct = tasks.length === 0 ? 100 : Math.round((done / tasks.length) * 100);

  if (plan.status === "mastered") {
    return <MasteredCard plan={plan} onOpenRoadmap={onOpenRoadmap} onCancel={onCancel} />;
  }

  return (
    <article
      className={cn(
        "card-glow flex flex-col gap-3 rounded-md border bg-surface-container p-5 transition-colors duration-300",
        plan.isFocus
          ? "card-glow border-glow border-transparent"
          : "card-glow border-outline-variant hover:border-outline",
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <span
          className={cn("h-2 w-2 rounded-full", STATUS_DOT[plan.status])}
          aria-hidden
        />
        <span className="text-xs text-on-surface-variant">
          {plan.sourceLabel}
        </span>
        {plan.isFocus && (
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
            Active Focus
          </span>
        )}
        {onCancel && (
          <button
            type="button"
            onClick={() => onCancel(plan.id)}
            aria-label={`Cancel ${plan.topic}`}
            title="Cancel this plan"
            className="ml-auto flex h-6 w-6 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
          >
            <X size={14} />
          </button>
        )}
      </header>

      <button
        type="button"
        onClick={() => onOpenRoadmap(plan)}
        aria-label={`Open roadmap for ${plan.topic}`}
        className="text-left"
      >
        <h3
          className="line-clamp-2 font-display text-lg font-bold leading-snug text-on-surface hover:underline"
          title={plan.topic}
        >
          {plan.topic}
        </h3>
      </button>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs text-on-surface-variant">
          <span>
            {done}/{tasks.length} steps
          </span>
          <span>{pct}%</span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-surface-container-highest"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${plan.topic} progress`}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width]",
              plan.isFocus ? "bg-primary" : "bg-secondary",
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {plan.masteredSummary && (
        <p className="text-xs leading-relaxed text-on-surface-variant">
          {plan.masteredSummary}
        </p>
      )}

      {sourceRef && (
        <a
          href={sourceRef.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-fit items-center gap-1.5 text-xs font-medium text-secondary hover:underline"
        >
          <ExternalLink size={12} />
          Source: {sourceRef.title}
        </a>
      )}

      <footer className="mt-auto flex items-center justify-between pt-1">
        <NotesButton plan={plan} onOpenNotes={onOpenNotes} />
        {plan.tags[0] && (
          <span className="rounded-full border border-outline-variant px-2 py-0.5 font-mono text-xs text-on-surface-variant">
            #{plan.tags[0]}
          </span>
        )}
      </footer>
    </article>
  );
}

function MasteredCard({
  plan,
  onOpenRoadmap,
  onCancel,
}: {
  plan: LearningPlan;
  onOpenRoadmap: (plan: LearningPlan) => void;
  onCancel?: (planId: string) => void;
}) {
  return (
    <article className="card-glow flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5">
      <header className="flex flex-wrap items-center gap-2">
        <span className={cn("h-2 w-2 rounded-full", STATUS_DOT.mastered)} />
        <span className="text-xs text-on-surface-variant">
          {plan.sourceLabel}
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={() => onCancel(plan.id)}
            aria-label={`Cancel ${plan.topic}`}
            title="Cancel this plan"
            className="ml-auto flex h-6 w-6 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
          >
            <X size={14} />
          </button>
        )}
      </header>
      <button
        type="button"
        onClick={() => onOpenRoadmap(plan)}
        aria-label={`Open roadmap for ${plan.topic}`}
        className="text-left"
      >
        <h3
          className="line-clamp-2 font-display text-lg font-bold leading-snug text-on-surface hover:underline"
          title={plan.topic}
        >
          {plan.topic}
        </h3>
      </button>
      <p className="text-xs text-on-surface-variant">
        Mastered {plan.masteredAt ? new Date(plan.masteredAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}
      </p>
      {plan.masteredSummary && (
        <p className="text-xs leading-relaxed text-on-surface-variant">
          {plan.masteredSummary}
        </p>
      )}
      <footer className="mt-auto flex items-center justify-between pt-1">
        <span className="text-xs font-medium text-primary">
          Click to review the roadmap
        </span>
        {plan.tags[0] && (
          <span className="rounded-full border border-outline-variant px-2 py-0.5 font-mono text-xs text-on-surface-variant">
            #{plan.tags[0]}
          </span>
        )}
      </footer>
    </article>
  );
}

function NotesButton({
  plan,
  onOpenNotes,
}: {
  plan: LearningPlan;
  onOpenNotes: (plan: LearningPlan) => void;
}) {
  const hasCode = plan.tags.includes("DevOps");
  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-1.5 border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
      onClick={() => onOpenNotes(plan)}
    >
      {hasCode ? <Code size={14} /> : <FileText size={14} />}
      Notes &amp; Snippets
      {!hasCode && <SquarePen size={12} className="opacity-60" />}
    </Button>
  );
}
