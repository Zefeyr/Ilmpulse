"use client";

import { useState } from "react";
import {
  ChevronDown,
  Code,
  ExternalLink,
  FileText,
  SquarePen,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { ChecklistTask, LearningPlan } from "@/lib/types";

const STATUS_DOT: Record<LearningPlan["status"], string> = {
  to_learn: "bg-outline",
  in_progress: "bg-secondary",
  mastered: "bg-primary",
};

export function PlanCard({
  plan,
  sourceRef,
  onToggleTask,
  onOpenNotes,
  onCancel,
}: {
  plan: LearningPlan;
  sourceRef?: { title: string; url: string };
  onToggleTask: (planId: string, taskId: string) => void;
  onOpenNotes: (plan: LearningPlan) => void;
  onCancel?: (planId: string) => void;
}) {
  const tasks = plan.tasks;
  const done = tasks.filter((t) => t.isCompleted).length;
  const pct = tasks.length === 0 ? 100 : Math.round((done / tasks.length) * 100);
  const nextTask = tasks.find((t) => !t.isCompleted);
  const [expanded, setExpanded] = useState(false);
  const collapsible = tasks.length > 4;
  const visibleTasks = expanded || !collapsible ? tasks : tasks.slice(0, 3);

  if (plan.status === "mastered") {
    return <MasteredCard plan={plan} />;
  }

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-md border bg-surface-container p-5 transition-colors duration-300",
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

      <h3
        className={cn(
          "font-display text-lg font-bold leading-snug text-on-surface",
          plan.domains.length > 0 && "",
        )}
      >
        {plan.topic}
      </h3>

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

      {tasks.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <ul className="flex flex-col gap-1.5">
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={() => onToggleTask(plan.id, task.id)}
              />
            ))}
          </ul>
          {collapsible && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="flex w-fit items-center gap-1 text-xs font-medium text-secondary hover:underline"
            >
              <ChevronDown
                size={13}
                className={cn(
                  "transition-transform duration-200",
                  expanded && "rotate-180",
                )}
              />
              {expanded
                ? "Show less"
                : `Show all ${tasks.length} steps (${tasks.length - 3} more)`}
            </button>
          )}
        </div>
      )}

      {!expanded && nextTask && collapsible && (
        <p className="text-xs text-on-surface-variant">
          <span className="font-semibold text-primary">Next:</span>{" "}
          {nextTask.title}
        </p>
      )}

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

function TaskRow({
  task,
  onToggle,
}: {
  task: ChecklistTask;
  onToggle: () => void;
}) {
  return (
    <li>
      <label
        className={cn(
          "flex cursor-pointer items-start gap-2.5 rounded px-1 py-1 text-sm hover:bg-surface-container-low",
          task.isCompleted && "text-outline line-through",
        )}
      >
        <Checkbox
          checked={task.isCompleted}
          onCheckedChange={onToggle}
          className="mt-0.5 border-outline-variant data-[state=checked]:border-primary data-[state=checked]:bg-primary"
        />
        <span>{task.title}</span>
      </label>
    </li>
  );
}

function MasteredCard({ plan }: { plan: LearningPlan }) {
  return (
    <article className="card-glow flex flex-col gap-3 rounded-md border border-outline-variant bg-surface-container p-5">
      <header className="flex flex-wrap items-center gap-2">
        <span className={cn("h-2 w-2 rounded-full", STATUS_DOT.mastered)} />
        <span className="text-xs text-on-surface-variant">
          {plan.sourceLabel}
        </span>
      </header>
      <h3 className="font-display text-lg font-bold leading-snug text-on-surface">
        {plan.topic}
      </h3>
      <p className="text-xs text-on-surface-variant">
        Mastered {plan.masteredAt ? new Date(plan.masteredAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : ""}
      </p>
      {plan.masteredSummary && (
        <p className="text-xs leading-relaxed text-on-surface-variant">
          {plan.masteredSummary}
        </p>
      )}
      <footer className="mt-auto flex items-center justify-between pt-1">
        <NotesButton plan={plan} onOpenNotes={() => {}} />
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
