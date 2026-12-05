"use client";

import { useMemo, useState } from "react";
import {
  BookMarked,
  Plus,
  Verified,
  FolderKanban,
} from "lucide-react";

import { NewTopicModal } from "@/components/learn/new-topic-modal";
import { NotesDrawer } from "@/components/learn/notes-drawer";
import { PlanCard } from "@/components/learn/plan-card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { ChecklistTask, LearningPlan, PlanStats } from "@/lib/types";

const KANBAN_COLUMNS = [
  { status: "to_learn", label: "To Learn", dot: "bg-outline" },
  { status: "in_progress", label: "In Progress", dot: "bg-secondary" },
  { status: "mastered", label: "Mastered", dot: "bg-primary" },
] as const;

/**
 * Kanban transition rule: checking the first task starts a plan
 * (to_learn → in_progress); completing every task masters it
 * (→ mastered, stamped with today's date); unchecking any task after
 * that reverts to in_progress. Client-side only until persistence lands.
 */
function deriveStatus(
  plan: LearningPlan,
  tasks: ChecklistTask[],
): LearningPlan["status"] {
  const done = tasks.filter((t) => t.isCompleted).length;

  if (done === 0) return plan.status === "mastered" ? "mastered" : "to_learn";
  if (done === tasks.length && tasks.length > 0) {
    return "mastered";
  }
  return "in_progress";
}

interface VaultEntry {
  tag: string;
  savedAt: string;
  title: string;
  description: string;
  action: string;
}

const MOCK_VAULT: VaultEntry[] = [
  {
    tag: "#LLMs",
    savedAt: "Dec 2",
    title: "DeepSeek-R1 paper",
    description: "Includes 2 markdown notes & GRPO reward snippet.",
    action: "Open Markdown Note",
  },
  {
    tag: "#DevOps",
    savedAt: "Dec 1",
    title: "vllm-project/vllm-v2",
    description: "Docker Compose quickstart & RDMA KV-cache flags.",
    action: "Open Code Snippet",
  },
  {
    tag: "#Vision",
    savedAt: "Nov 30",
    title: "DINOv3",
    description: "Zero-shot segmentation benchmark notes & weights link.",
    action: "Open Markdown Note",
  },
];

export function LearningHub({
  plans: initialPlans,
  stats,
}: {
  plans: LearningPlan[];
  stats: PlanStats;
}) {
  const [plans, setPlans] = useState(initialPlans);
  const [notesPlan, setNotesPlan] = useState<LearningPlan | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newTopic, setNewTopic] = useState<string | null>(null);

  const toggleTask = (planId: string, taskId: string) => {
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;

        const tasks = plan.tasks.map((t) =>
          t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t,
        );

        const status = deriveStatus(plan, tasks);
        const masteredAt =
          status === "mastered" && plan.status !== "mastered"
            ? new Date().toISOString()
            : plan.masteredAt;

        return { ...plan, tasks, status, masteredAt };
      }),
    );
  };

  const openNotes = (plan: LearningPlan) => {
    setNotesPlan(plan);
    setNotesOpen(true);
  };

  const byStatus = useMemo(() => {
    const grouped: Record<string, LearningPlan[]> = {
      to_learn: [],
      in_progress: [],
      mastered: [],
    };
    for (const plan of plans) grouped[plan.status].push(plan);
    return grouped;
  }, [plans]);

  const weekBars = [0.4, 0.7, 1, 0.6, 0.9, 1, 0.5];

  return (
    <div className="flex flex-col gap-6">
      <header className="anim-enter flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Personal Learning Hub
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Turn saved papers, repos, and architectures into structured
            execution plans.
          </p>
        </div>
        <Button className="gap-2" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          Add Custom Topic
        </Button>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="anim-enter" style={{ animationDelay: "80ms" }}>
          <StatTile
            icon={<Verified size={18} className="text-primary" />}
            label="Topics Mastered"
            value={`${stats.topicsMastered} Topics`}
          />
        </div>
        <div className="anim-enter" style={{ animationDelay: "140ms" }}>
        <StatTile
          icon={<span className="flex items-end gap-0.5">
            {weekBars.map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-sm bg-primary"
                style={{ height: `${h * 20}px`, opacity: h }}
              />
            ))}
          </span>}
          label="Learning Streak"
          value={`${stats.streakDays} Days`}
          valueClassName="text-primary"
        />
        </div>
        <div className="anim-enter" style={{ animationDelay: "200ms" }}>
        <StatTile
          icon={
            <span className="font-mono text-xs text-secondary">
              {stats.weeklyStepsDone}/{stats.weeklyStepsTotal}
            </span>
          }
          label="Weekly Completion"
          value={`${stats.weeklyCompletionPct}%`}
          valueClassName="text-secondary"
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
            <div
              className="h-full rounded-full bg-secondary"
              style={{ width: `${stats.weeklyCompletionPct}%` }}
            />
          </div>
        </StatTile>
        </div>
      </div>

      <Tabs defaultValue="board">
        <TabsList className="h-auto w-fit gap-1 rounded-none border-b border-outline-variant bg-transparent p-0">
          <TabsTrigger
            value="board"
            className="gap-2 rounded-t-md rounded-none border border-b-0 px-4 py-2 data-[state=active]:border-secondary data-[state=active]:bg-secondary-container/30 data-[state=active]:text-secondary data-[state=inactive]:border-outline-variant data-[state=inactive]:bg-surface-container-low data-[state=inactive]:text-on-surface-variant"
          >
            <FolderKanban size={15} />
            Active Learning Board
          </TabsTrigger>
          <TabsTrigger
            value="vault"
            className="gap-2 rounded-t-md rounded-none border border-b-0 px-4 py-2 data-[state=active]:border-secondary data-[state=active]:bg-secondary-container/30 data-[state=active]:text-secondary data-[state=inactive]:border-outline-variant data-[state=inactive]:bg-surface-container-low data-[state=inactive]:text-on-surface-variant"
          >
            <BookMarked size={15} />
            Resource Vault
          </TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="mt-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            {KANBAN_COLUMNS.map((col, i) => (
              <section
                key={col.status}
                className="anim-enter flex flex-col gap-3"
                style={{ animationDelay: `${240 + i * 80}ms` }}
              >
                <div className="flex items-center gap-2">
                  <span className={cn("h-2.5 w-2.5 rounded-full", col.dot)} />
                  <h2 className="font-display text-sm font-bold text-on-surface">
                    {col.label}
                  </h2>
                  <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-xs text-on-surface-variant">
                    {byStatus[col.status].length}
                  </span>
                </div>
                <div className="flex flex-col gap-4 rounded-md bg-surface-container-low p-3">
                  {byStatus[col.status].length === 0 && (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Nothing here yet.
                    </p>
                  )}
                  {byStatus[col.status].map((plan) => (
                    <PlanCard
                      key={plan.id}
                      plan={plan}
                      onToggleTask={toggleTask}
                      onOpenNotes={openNotes}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="vault" className="mt-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {MOCK_VAULT.map((entry) => (
              <article
                key={entry.title}
                className="card-glow-blue flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-5 transition-colors duration-300 hover:border-outline"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-xs text-primary">
                    {entry.tag}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Saved {entry.savedAt}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-on-surface">
                  {entry.title}
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {entry.description}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-auto w-fit border-outline-variant bg-transparent text-secondary hover:bg-surface-container-high hover:text-secondary"
                >
                  {entry.action}
                </Button>
              </article>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {newTopic && (
        <p className="rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-xs text-primary">
          Checklist generation for “{newTopic}” will be wired to
          /api/generate-checklist once the AI endpoint lands.
        </p>
      )}

      <NotesDrawer
        plan={notesPlan}
        open={notesOpen}
        onOpenChange={setNotesOpen}
      />
      <NewTopicModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onGenerate={(topic) => setNewTopic(topic)}
      />
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  valueClassName,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="card-glow flex items-center justify-between rounded-md border border-outline-variant bg-surface-container p-5 transition-colors duration-300 hover:border-outline">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
          {label}
        </span>
        <span
          className={cn(
            "font-display text-2xl font-bold text-on-surface",
            valueClassName,
          )}
        >
          {value}
        </span>
        {children}
      </div>
      <span className="flex h-11 w-11 items-center justify-center rounded-md bg-primary/15">
        {icon}
      </span>
    </div>
  );
}
