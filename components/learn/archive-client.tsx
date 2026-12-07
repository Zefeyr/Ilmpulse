"use client";

import { useMemo, useState } from "react";
import { Inbox, Verified } from "lucide-react";

import { PlanCard } from "@/components/learn/plan-card";
import { RoadmapDialog } from "@/components/learn/roadmap-dialog";
import type { ChecklistTask, LearningPlan } from "@/lib/types";

/**
 * Archive: the history of mastered plans. Mastering a plan on the learning
 * board moves it here (the board keeps only active plans). Reviewing a
 * roadmap works like on the board — checking a step un-masters the plan,
 * which returns it to the board.
 */
export function ArchiveClient({ plans }: { plans: LearningPlan[] }) {
  const [plans_, setPlans] = useState(plans);
  const [roadmapPlan, setRoadmapPlan] = useState<LearningPlan | null>(null);
  const [roadmapOpen, setRoadmapOpen] = useState(false);

  const mastered = useMemo(
    () =>
      plans_
        .filter((p) => p.status === "mastered")
        .sort(
          (a, b) =>
            (b.masteredAt ? Date.parse(b.masteredAt) : 0) -
            (a.masteredAt ? Date.parse(a.masteredAt) : 0),
        ),
    [plans_],
  );

  const totalSteps = mastered.reduce((sum, p) => sum + p.tasks.length, 0);

  const toggleTask = (planId: string, taskId: string) => {
    // Unchecking a step in the archive un-masters the plan; it returns to the
    // learning board on the next visit. The server action re-derives status.
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        const tasks = plan.tasks.map((t) =>
          t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t,
        );
        const done = tasks.filter((t) => t.isCompleted).length;
        const status =
          plan.status === "mastered" && done === tasks.length && tasks.length > 0
            ? "mastered"
            : done === 0
              ? "to_learn"
              : "in_progress";
        return { ...plan, tasks, status } as LearningPlan;
      }),
    );
    setRoadmapPlan((prev) => {
      if (!prev || prev.id !== planId) return prev;
      const tasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t,
      );
      const done = tasks.filter((t) => t.isCompleted).length;
      const status =
        done === tasks.length && tasks.length > 0
          ? "mastered"
          : done === 0
            ? "to_learn"
            : "in_progress";
      return { ...prev, tasks, status } as LearningPlan;
    });
  };

  const replaceTasks = (planId: string, tasks: ChecklistTask[]) => {
    const apply = (plan: LearningPlan): LearningPlan => ({
      ...plan,
      tasks,
    });
    setPlans((prev) => prev.map((p) => (p.id === planId ? apply(p) : p)));
    setRoadmapPlan((prev) => (prev && prev.id === planId ? apply(prev) : prev));
  };

  const renameTopic = (planId: string, topic: string) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, topic } : p)),
    );
    setRoadmapPlan((prev) =>
      prev && prev.id === planId ? { ...prev, topic } : prev,
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="anim-enter flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Archive</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Every plan you have mastered — your learning history.
          </p>
        </div>
        {mastered.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs text-on-surface-variant">
            <Verified size={13} className="text-primary" />
            {mastered.length} mastered • {totalSteps} steps
          </div>
        )}
      </header>

      {mastered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center">
          <Inbox size={24} className="text-on-surface-variant" />
          <p className="text-sm font-medium text-on-surface">
            Nothing archived yet
          </p>
          <p className="max-w-sm text-xs text-on-surface-variant">
            Master a plan on your learning board and it will appear here as
            part of your history.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {mastered.map((plan, i) => (
            <div
              key={plan.id}
              className="anim-enter"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <PlanCard
                plan={plan}
                onOpenRoadmap={(p) => {
                  setRoadmapPlan(p);
                  setRoadmapOpen(true);
                }}
                onOpenNotes={() => {}}
                onCancel={undefined}
              />
            </div>
          ))}
        </div>
      )}

      <RoadmapDialog
        plan={roadmapPlan}
        open={roadmapOpen}
        onOpenChange={setRoadmapOpen}
        onRename={renameTopic}
        onToggleTask={toggleTask}
        onTasksReplaced={replaceTasks}
      />
    </div>
  );
}
