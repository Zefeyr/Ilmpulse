"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import {
  BookMarked,
  ExternalLink,
  Inbox,
  Sparkles,
  Verified,
  FolderKanban,
} from "lucide-react";

import { DetailDrawer } from "@/components/radar/detail-drawer";
import { NewTopicModal, type GeneratedStep } from "@/components/learn/new-topic-modal";
import { NotesDrawer } from "@/components/learn/notes-drawer";
import { PlanCard } from "@/components/learn/plan-card";
import { RoadmapDialog } from "@/components/learn/roadmap-dialog";
import { SuggestedPlans, type SuggestedPlan } from "@/components/learn/suggested-plans";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KIND_META, KIND_OF, SOURCE_LABEL } from "@/components/radar/kind-meta";
import { useSavedItems } from "@/lib/saved-items";
import { createPlan, deletePlan, toggleTask as toggleTaskAction } from "@/app/actions/plans";
import { cn } from "@/lib/utils";
import type {
  ChecklistTask,
  FeedItem,
  LearningPlan,
  PlanStats,
} from "@/lib/types";

const KANBAN_COLUMNS = [
  { status: "to_learn", label: "To Learn", dot: "bg-outline" },
  { status: "in_progress", label: "In Progress", dot: "bg-secondary" },
  { status: "mastered", label: "Mastered", dot: "bg-primary" },
] as const;

/**
 * Kanban transition rule: checking the first task starts a plan
 * (to_learn → in_progress); completing every task masters it
 * (→ mastered, stamped with today's date); unchecking any task after
 * that reverts to in_progress. The server re-derives status from task
 * rows on persist; this keeps the optimistic local view consistent.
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

/** AI roadmap steps when provided; template fallback otherwise. */
function buildCustomTasks(
  topic: string,
  planId: string,
  startSeq: number,
  steps?: GeneratedStep[],
): ChecklistTask[] {
  const resolved =
    steps && steps.length >= 4
      ? steps
      : [
          { title: `Skim a primer on ${topic} and set a goal`, resources: [] },
          { title: `Deep-dive the core concepts of ${topic}`, resources: [] },
          { title: `Build a small hands-on project using ${topic}`, resources: [] },
          { title: `Write a teach-back summary of ${topic}`, resources: [] },
        ];
  return resolved.map((step, i) => ({
    id: `custom-${planId}-${startSeq + i}`,
    planId,
    title: step.title,
    notes: null,
    isCompleted: false,
    position: startSeq + i,
    resources: step.resources?.length ? step.resources : null,
  }));
}

const ROADMAP_TOPIC_RE = /^(.+) Roadmap$/;
/** Resolves the domain a plan covers (tag first, "{X} Roadmap" topic second). */
const topicDomainOf = (plan: LearningPlan): string | undefined =>
  plan.tags[0] ?? plan.topic.match(ROADMAP_TOPIC_RE)?.[1];

export function LearningHub({
  plans: initialPlans,
  stats,
  feedItems,
}: {
  plans: LearningPlan[];
  stats: PlanStats;
  feedItems: FeedItem[];
}) {
  const { savedItems, toggleSave } = useSavedItems();
  const [plans, setPlans] = useState(initialPlans);
  const [notesPlan, setNotesPlan] = useState<LearningPlan | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [roadmapPlan, setRoadmapPlan] = useState<LearningPlan | null>(null);
  const [roadmapOpen, setRoadmapOpen] = useState(false);
  const [vaultItem, setVaultItem] = useState<FeedItem | null>(null);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [tab, setTab] = useState("board");
  const [flashColumn, setFlashColumn] = useState<
    LearningPlan["status"] | null
  >(null);
  const [, startTransition] = useTransition();
  const customSeq = useRef(initialPlans.length);

  const flash = (status: LearningPlan["status"]) => {
    setTab("board");
    setFlashColumn(status);
    window.setTimeout(() => setFlashColumn(null), 1600);
  };

  const itemsById = useMemo(
    () => new Map(feedItems.map((item) => [item.id, item])),
    [feedItems],
  );

  const sourceRefFor = (plan: LearningPlan) => {
    const item = plan.feedItemId ? itemsById.get(plan.feedItemId) : undefined;
    return item ? { title: item.title, url: item.url } : undefined;
  };

  const toggleTask = (planId: string, taskId: string) => {
    // Compute the optimistic result synchronously from current state —
    // the updater passed to setPlans must not be the source of the
    // persisted status (it can race under startTransition).
    const target = plans.find((p) => p.id === planId);
    const task = target?.tasks.find((t) => t.id === taskId);
    if (!target || !task) return;

    // One updater serves both the board list and the open roadmap dialog,
    // so a tick in the dialog is reflected immediately in both.
    const applyToggle = (plan: LearningPlan): LearningPlan => {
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
    };

    setPlans((prev) => prev.map(applyToggle));
    setRoadmapPlan((prev) => (prev ? applyToggle(prev) : prev));

    // Persist only database-backed plans (client-generated ids like
    // "plan-custom-*"/"plan-sugg-*" are persisted by createPlan separately).
    if (!planId.startsWith("plan-")) {
      startTransition(async () => {
        const result = await toggleTaskAction(
          planId,
          taskId,
          !task.isCompleted,
        );
        if (!result.ok) console.warn("[plans] toggleTask:", result.error);
      });
    }
  };

  const openNotes = (plan: LearningPlan) => {
    setNotesPlan(plan);
    setNotesOpen(true);
  };

  const openVaultItem = (item: FeedItem) => {
    setVaultItem(item);
    setVaultOpen(true);
  };
  const startSuggestedPlan = (suggestion: SuggestedPlan) => {
    const id = `plan-${suggestion.id}`;
    const topic = `${suggestion.domain} Roadmap`;
    // Duplicate guard by id (session) and topic (survives reload — the DB
    // plan reloaded from Supabase has a uuid id, so only topic matches).
    if (plans.some((p) => p.id === id || p.topic === topic)) return;
    const newPlan: LearningPlan = {
      id,
      feedItemId: null,
      topic,
      goal: suggestion.reason,
      status: "to_learn",
      isFocus: false,
      sourceLabel: "Suggested • AI Generated",
      domains: [suggestion.domain as LearningPlan["domains"][number]],
      tags: [suggestion.domain],
      tasks: suggestion.roadmap.map((step, i) => ({
        id: `${id}-task-${i}`,
        planId: id,
        title: step.title,
        notes: null,
        isCompleted: false,
        position: i,
        resources: step.resources?.length ? step.resources : null,
      })),
    };
    setPlans((prev) => [newPlan, ...prev]);

    // Persist when the user is signed in; anonymous users keep the
    // session-only demo behavior.
    startTransition(async () => {
      const result = await createPlan({
        topic: newPlan.topic,
        goal: newPlan.goal,
        feedItemId: newPlan.feedItemId,
        status: newPlan.status,
        tasks: newPlan.tasks.map((t) => ({
          title: t.title,
          position: t.position,
          resources: t.resources ?? undefined,
        })),
      });
      if (!result.ok) {
        console.warn("[plans] createPlan:", result.error);
      } else if (result.id) {
        // Re-key client ids to the database ids so subsequent toggles persist.
        setPlans((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  id: result.id!,
                  tasks: p.tasks.map((t) => ({
                    ...t,
                    id: `${result.id}-task-${t.position}`,
                    planId: result.id!,
                  })),
                }
              : p,
          ),
        );
      }
    });
  };

  const cancelPlan = (planId: string) => {
    setPlans((prev) => prev.filter((p) => p.id !== planId));
    if (!planId.startsWith("plan-")) {
      startTransition(async () => {
        const result = await deletePlan(planId);
        if (!result.ok) console.warn("[plans] deletePlan:", result.error);
      });
    }
  };

  const openRoadmap = (plan: LearningPlan) => {
    setRoadmapPlan(plan);
    setRoadmapOpen(true);
  };

  /** Renames locally for everyone; DB write happens in the dialog. */
  const renameTopic = (planId: string, topic: string) => {
    setPlans((prev) =>
      prev.map((p) => (p.id === planId ? { ...p, topic } : p)),
    );
    setRoadmapPlan((prev) =>
      prev && prev.id === planId ? { ...prev, topic } : prev,
    );
  };

  /** New task list after an AI adjustment — derives status like toggles do. */
  const replaceTasks = (planId: string, tasks: ChecklistTask[]) => {
    const apply = (plan: LearningPlan): LearningPlan => {
      const done = tasks.filter((t) => t.isCompleted).length;
      const status: LearningPlan["status"] =
        plan.status === "mastered"
          ? "mastered"
          : done === 0
            ? "to_learn"
            : done === tasks.length
              ? "mastered"
              : "in_progress";
      return { ...plan, tasks, status };
    };
    setPlans((prev) => prev.map((p) => (p.id === planId ? apply(p) : p)));
    setRoadmapPlan((prev) => (prev && prev.id === planId ? apply(prev) : prev));
  };

  const addCustomTopic = (topic: string, steps?: GeneratedStep[]) => {
    const id = `plan-custom-${++customSeq.current}`;
    const newPlan: LearningPlan = {
      id,
      feedItemId: null,
      topic,
      goal: null,
      status: "to_learn",
      isFocus: false,
      sourceLabel: "Personal Plan • AI Generated",
      domains: [],
      tags: [],
      tasks: buildCustomTasks(topic, id, 0, steps),
    };
    setPlans((prev) => [newPlan, ...prev]);

    // Persist when the user is signed in; anonymous users keep the
    // session-only demo behavior.
    startTransition(async () => {
      const result = await createPlan({
        topic: newPlan.topic,
        goal: newPlan.goal,
        feedItemId: newPlan.feedItemId,
        status: newPlan.status,
        tasks: newPlan.tasks.map((t) => ({
          title: t.title,
          position: t.position,
          resources: t.resources ?? undefined,
        })),
      });
      if (!result.ok) {
        console.warn("[plans] createPlan:", result.error);
      } else if (result.id) {
        // Re-key client ids to the database ids so subsequent toggles persist.
        setPlans((prev) =>
          prev.map((p) =>
            p.id === id
              ? {
                  ...p,
                  id: result.id!,
                  tasks: p.tasks.map((t) => ({
                    ...t,
                    id: `${result.id}-task-${t.position}`,
                    planId: result.id!,
                  })),
                }
              : p,
          ),
        );
      }
    });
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

  // Anti-overwhelm dedupe: domains the user already started (suggested or
  // custom "{X} Roadmap" plans) and domains covered by board plans are never
  // re-suggested. Built from plan topics because the DB persists only
  // topic/goal/status — id prefixes, sourceLabel, tags, and domains are
  // client-side only and vanish on reload.
  const startedSuggestedDomains = useMemo(
    () =>
      new Set(
        plans
          .filter(
            (p) =>
              p.id.startsWith("plan-sugg-") ||
              p.sourceLabel.startsWith("Suggested") ||
              ROADMAP_TOPIC_RE.test(p.topic),
          )
          .map(topicDomainOf)
          .filter(Boolean) as string[],
      ),
    [plans],
  );
  const activeDomains = useMemo(
    () =>
      new Set([
        ...plans.flatMap((p) =>
          p.domains.length > 0 ? p.domains.map(String) : [],
        ),
        ...plans
          .map(topicDomainOf)
          .filter((d): d is string => Boolean(d)),
      ]),
    [plans],
  );

  // Topics Mastered derives from live board state so the tile reacts to
  // mastering immediately. Weekly completion + streak are time-based server
  // stats (driven by task completed_at timestamps) and deliberately NOT
  // derived from the board — mastering a plan must never reset them.
  const liveStats = useMemo(() => {
    return {
      topicsMastered:
        stats.topicsMastered - (initialPlans.filter((p) => p.status === "mastered").length) + byStatus.mastered.length,
      stepsDone: stats.weeklyStepsDone,
      stepsTotal: stats.weeklyStepsTotal,
      weeklyCompletionPct: stats.weeklyCompletionPct,
    };
  }, [byStatus, stats, initialPlans]);

  const startNextPlan = () => {
    const next = byStatus.to_learn[0];
    if (!next || next.tasks.length === 0) return;
    toggleTask(next.id, next.tasks[0].id);
  };

  const weekBars = [0.4, 0.7, 1, 0.6, 0.9, 1, 0.5];

  return (
    <div className="flex flex-col gap-6">
      <header className="anim-enter flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">
            Personal Learning Hub
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Turn saved tech signals into structured learning roadmaps.
          </p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="anim-enter" style={{ animationDelay: "80ms" }}>
          <StatTile
            icon={<Verified size={18} className="text-primary" />}
            label="Topics Mastered"
            value={`${liveStats.topicsMastered} Topics`}
            hint="Click to view your mastered topics"
            onClick={() => flash("mastered")}
          />
        </div>
        <div className="anim-enter" style={{ animationDelay: "140ms" }}>
        <StatTile
          icon={<span className="flex items-end gap-0.5" title="Tasks completed per day this week">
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
          hint="Consecutive days with at least one completed step (demo data)"
        />
        </div>
        <div className="anim-enter" style={{ animationDelay: "200ms" }}>
        <StatTile
          icon={
            <span className="font-mono text-xs text-secondary">
              {liveStats.stepsDone}/{liveStats.stepsTotal}
            </span>
          }
          label="Weekly Completion"
          value={`${liveStats.weeklyCompletionPct}%`}
          valueClassName="text-secondary"
          hint="Click to view plans in progress"
          onClick={() => flash("in_progress")}
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
            <div
              className="h-full rounded-full bg-secondary"
              style={{ width: `${liveStats.weeklyCompletionPct}%` }}
            />
          </div>
        </StatTile>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <TabsList className="h-auto w-fit gap-2 rounded-none border-none bg-transparent p-0">
            <TabsTrigger
              value="board"
              className="gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-200 data-[state=active]:border-primary/60 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=inactive]:border-outline-variant data-[state=inactive]:bg-surface-container-low data-[state=inactive]:text-on-surface-variant data-[state=inactive]:hover:border-outline data-[state=inactive]:hover:text-on-surface"
            >
              <FolderKanban size={14} />
              Active Learning Board
            </TabsTrigger>
            <TabsTrigger
              value="vault"
              className="gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors duration-200 data-[state=active]:border-primary/60 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=inactive]:border-outline-variant data-[state=inactive]:bg-surface-container-low data-[state=inactive]:text-on-surface-variant data-[state=inactive]:hover:border-outline data-[state=inactive]:hover:text-on-surface"
            >
              <BookMarked size={14} />
              Resource Vault
            </TabsTrigger>
          </TabsList>
          {tab === "board" && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/60 hover:text-primary"
              onClick={() => setModalOpen(true)}
            >
              <Sparkles size={14} />
              Generate Personal Learning Plan
            </Button>
          )}
        </div>

        <TabsContent value="board" className="mt-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {KANBAN_COLUMNS.map((col, i) => {
              const columnPlans = byStatus[col.status];
              const stepsDone = columnPlans.reduce(
                (sum, p) => sum + p.tasks.filter((t) => t.isCompleted).length,
                0,
              );
              const stepsTotal = columnPlans.reduce(
                (sum, p) => sum + p.tasks.length,
                0,
              );
              return (
                <section
                  key={col.status}
                  className={cn(
                    "anim-enter flex flex-col gap-3 rounded-md transition-shadow duration-500",
                    flashColumn === col.status && "ring-1 ring-primary",
                  )}
                  style={{ animationDelay: `${240 + i * 80}ms` }}
                >
                  <div className="flex items-center gap-2">
                    <span className={cn("h-2.5 w-2.5 rounded-full", col.dot)} />
                    <h2 className="font-display text-sm font-bold text-on-surface">
                      {col.label}
                    </h2>
                    <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-mono text-xs text-on-surface-variant">
                      {columnPlans.length}
                    </span>
                    {col.status === "to_learn" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-auto h-7 gap-1 px-2 text-xs text-secondary hover:bg-secondary-container/20 hover:text-secondary"
                        disabled={columnPlans.length === 0}
                        onClick={startNextPlan}
                      >
                        Start next
                      </Button>
                    )}
                    {col.status === "in_progress" && stepsTotal > 0 && (
                      <span className="ml-auto font-mono text-[11px] text-on-surface-variant">
                        {stepsDone}/{stepsTotal} steps done
                      </span>
                    )}
                    {col.status === "mastered" && columnPlans.length > 0 && (
                      <span className="ml-auto flex items-center gap-1 text-[11px] font-medium text-primary">
                        <Verified size={12} />
                        nice work
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 rounded-md bg-surface-container-low p-3">
                    {columnPlans.length === 0 && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        Nothing here yet.
                      </p>
                    )}
                    {columnPlans.map((plan) => (
                      <PlanCard
                        key={plan.id}
                        plan={plan}
                        sourceRef={sourceRefFor(plan)}
                        onOpenRoadmap={openRoadmap}
                        onOpenNotes={openNotes}
                        onCancel={cancelPlan}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="vault" className="mt-5 flex flex-col gap-8">
          <SuggestedPlans
            startedDomains={startedSuggestedDomains}
            activeDomains={activeDomains}
            onStart={startSuggestedPlan}
          />

          <section className="flex flex-col gap-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
              <BookMarked size={18} className="text-secondary" />
              Saved Articles &amp; Repos
              <span className="text-xs font-medium text-on-surface-variant">
                {savedItems.length} saved from Tech Radar
              </span>
            </h2>
            {savedItems.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center">
                <Inbox size={24} className="text-on-surface-variant" />
                <p className="text-sm font-medium text-on-surface">
                  Your vault is empty
                </p>
                <p className="max-w-sm text-xs text-on-surface-variant">
                  Save papers, repos, and news from the Tech Radar and they
                  will appear here — your saves also power the suggested
                  learning plans above.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {savedItems.map((item) => {
                  const kind = KIND_OF[item.source];
                  const meta = KIND_META[kind];
                  return (
                    <article
                      key={item.id}
                      className="card-glow-blue flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container p-5 transition-colors duration-300 hover:border-outline"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                            meta.chip,
                          )}
                        >
                          <meta.icon size={11} />
                          {meta.label}
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {SOURCE_LABEL[item.source]}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openVaultItem(item)}
                        className="text-left font-display text-base font-bold text-on-surface hover:underline"
                        aria-label={`Open AI breakdown for ${item.title}`}
                      >
                        {item.title}
                      </button>
                      <p className="text-xs text-on-surface-variant">
                        {item.domains.map((d) => `#${d}`).join(" ") ||
                          item.tags.map((t) => `#${t}`).join(" ")}
                      </p>
                      <div className="mt-auto flex items-center gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1.5 border-outline-variant bg-transparent px-2 text-xs text-secondary hover:bg-surface-container-high hover:text-secondary"
                          onClick={() => openVaultItem(item)}
                        >
                          <ExternalLink size={12} />
                          View AI Breakdown
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 gap-1.5 border-outline-variant bg-transparent px-2 text-xs text-on-surface-variant hover:border-error/60 hover:text-error"
                          onClick={() => toggleSave(item.id)}
                        >
                          Unsave
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </TabsContent>
      </Tabs>

      <DetailDrawer
        item={vaultItem ? { ...vaultItem, addedToPlan: true } : null}
        open={vaultOpen}
        onOpenChange={setVaultOpen}
        onTogglePlan={(item) => toggleSave(item.id)}
      />

      <NotesDrawer
        plan={notesPlan}
        open={notesOpen}
        onOpenChange={setNotesOpen}
      />
      <RoadmapDialog
        plan={roadmapPlan}
        open={roadmapOpen}
        onOpenChange={setRoadmapOpen}
        onRename={renameTopic}
        onToggleTask={toggleTask}
        onTasksReplaced={replaceTasks}
      />
      <NewTopicModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onGenerate={addCustomTopic}
      />
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  valueClassName,
  hint,
  onClick,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
  hint?: string;
  onClick?: () => void;
  children?: React.ReactNode;
}) {
  const content = (
    <div
      className={cn(
        "card-glow flex items-center justify-between rounded-md border border-outline-variant bg-surface-container p-5 transition-all duration-300 hover:border-outline hover:shadow-md",
        onClick && "cursor-pointer hover:border-primary/40",
      )}
      title={hint}
    >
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

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block w-full text-left"
        aria-label={hint ?? label}
      >
        {content}
      </button>
    );
  }
  return content;
}
