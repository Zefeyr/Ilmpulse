"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  BookOpen,
  FileText,
  LoaderCircle,
  MessageSquareText,
  Pencil,
  Send,
  X,
} from "lucide-react";

import { renamePlan, updatePlanTasks } from "@/app/actions/plans";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ChecklistTask, LearningPlan, TaskResource } from "@/lib/types";

/** Same bound as createPlan / the modal input. */
const MAX_TOPIC_LENGTH = 200;

/** Icon per AI-suggested resource type. */
const RESOURCE_META: Record<
  TaskResource["type"],
  { icon: typeof FileText; label: string }
> = {
  youtube: { icon: FileText, label: "YouTube" },
  codecademy: { icon: BookOpen, label: "Codecademy" },
  docs: { icon: FileText, label: "Docs" },
  article: { icon: FileText, label: "Article" },
  website: { icon: BookOpen, label: "Website" },
  course: { icon: BookOpen, label: "Course" },
  other: { icon: BookOpen, label: "Resource" },
};

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface GeneratedStep {
  title: string;
  resources: TaskResource[];
}

export function RoadmapDialog({
  plan,
  open,
  onOpenChange,
  onRename,
  onToggleTask,
  onTasksReplaced,
}: {
  plan: LearningPlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Local title update (the hub applies it to the board card too). */
  onRename: (planId: string, topic: string) => void;
  /** Same optimistic toggle flow the old inline checkboxes used. */
  onToggleTask: (planId: string, taskId: string) => void;
  /** New task list after an AI adjustment (board card progress updates). */
  onTasksReplaced: (planId: string, tasks: ChecklistTask[]) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [, startTransition] = useTransition();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reset transient state when a different plan opens.
  useEffect(() => {
    if (open) {
      setRenaming(false);
      setChatOpen(false);
      setMessages([]);
      setChatInput("");
      setChatError(null);
    }
  }, [open, plan?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  if (!plan) return null;

  const tasks = plan.tasks;
  const done = tasks.filter((t) => t.isCompleted).length;
  const isDbPlan = !plan.id.startsWith("plan-");

  const startRename = () => {
    setRenameDraft(plan.topic);
    setRenaming(true);
  };

  const saveRename = () => {
    const trimmed = renameDraft.trim().slice(0, MAX_TOPIC_LENGTH);
    if (!trimmed) return; // invalid input keeps the previous title
    setRenaming(false);
    if (trimmed === plan.topic) return;
    onRename(plan.id, trimmed);
    if (isDbPlan) {
      startTransition(async () => {
        const result = await renamePlan(plan.id, trimmed);
        if (!result.ok) console.warn("[plans] renamePlan:", result.error);
      });
    }
  };

  const sendMessage = () => {
    const text = chatInput.trim();
    if (!text || sending) return;
    setChatInput("");
    setChatError(null);
    setSending(true);
    const history = [...messages, { role: "user" as const, content: text }];
    setMessages(history);

    fetch("/api/roadmap-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: plan.id, messages: history }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? `request failed (${res.status})`);
        }
        return res.json() as Promise<{ steps?: GeneratedStep[] }>;
      })
      .then(async (data) => {
        const steps = Array.isArray(data.steps) ? data.steps : [];
        if (steps.length === 0) {
          throw new Error("empty roadmap returned");
        }
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "I updated your roadmap — the steps below reflect your request.",
          },
        ]);
        // Preserve completion for steps whose title is unchanged.
        const completedByTitle = new Map(
          tasks.map((t) => [t.title, { isCompleted: t.isCompleted, completedAt: t.completedAt ?? null }]),
        );
        const newTasks: ChecklistTask[] = steps.map((s, i) => {
          const prior = completedByTitle.get(s.title);
          return {
            id: `${plan.id}-task-${i}`,
            planId: plan.id,
            title: s.title,
            notes: null,
            isCompleted: prior?.isCompleted ?? false,
            position: i,
            completedAt: prior?.completedAt ?? null,
            resources: s.resources ?? null,
          };
        });
        onTasksReplaced(plan.id, newTasks);
        if (isDbPlan) {
          const persist = await updatePlanTasks(
            plan.id,
            newTasks.map((t) => ({
              title: t.title,
              resources: t.resources ?? undefined,
              isCompleted: t.isCompleted,
              completedAt: t.completedAt,
            })),
          );
          if (!persist.ok) {
            console.warn("[plans] updatePlanTasks:", persist.error);
          }
        }
      })
      .catch((err: Error) => {
        // Failed generation shows an inline error, never fabricated data.
        setChatError(
          err.message === "unauthenticated"
            ? "Sign in to adjust this roadmap with AI."
            : "Couldn't adjust the roadmap. The AI service may be unavailable.",
        );
      })
      .finally(() => setSending(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col gap-4 border-outline-variant bg-surface-container-low sm:max-w-xl">
        <DialogHeader className="gap-1">
          {/* The title stays mounted (visually hidden while renaming) so the
              dialog's a11y tree always has a DialogTitle for Radix. */}
          <DialogTitle className={cn("flex items-center gap-2 pr-8 font-display text-lg font-bold text-on-surface", renaming && "sr-only")}>
            <span title={plan.topic}>{plan.topic}</span>
            {!renaming && (
              <button
                type="button"
                onClick={startRename}
                aria-label={`Rename ${plan.topic}`}
                title="Rename this plan"
                className="text-on-surface-variant transition-colors hover:text-primary"
              >
                <Pencil size={14} />
              </button>
            )}
          </DialogTitle>
          {renaming && (
            <div className="flex items-center gap-2">
              <Input
                autoFocus
                value={renameDraft}
                onChange={(e) =>
                  setRenameDraft(e.target.value.slice(0, MAX_TOPIC_LENGTH))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveRename();
                  if (e.key === "Escape") setRenaming(false);
                }}
                maxLength={MAX_TOPIC_LENGTH}
                aria-label="Plan name"
                className="border-outline-variant bg-surface-container-lowest font-display text-base font-bold text-on-surface"
              />
              <Button size="sm" onClick={saveRename} disabled={!renameDraft.trim()}>
                Save
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRenaming(false)}
                className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                Cancel
              </Button>
            </div>
          )}
          <DialogDescription className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>{plan.sourceLabel}</span>
            <span aria-hidden>•</span>
            <span>
              {done}/{tasks.length} steps completed
            </span>
          </DialogDescription>
        </DialogHeader>

        <ol className="relative flex flex-1 flex-col gap-0 overflow-y-auto pr-1">
          {/* Connecting line from the first node to the last. */}
          <span
            aria-hidden
            className="absolute top-4 bottom-4 left-[15px] w-px bg-outline-variant"
          />
          {tasks.map((task, i) => (
            <li key={task.id} className="relative z-[1] flex gap-3 py-2">
              <StepNode index={i} completed={task.isCompleted} />
              <div className="flex flex-1 flex-col gap-1.5 pb-1">
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded px-1 py-0.5 text-sm hover:bg-surface-container",
                    task.isCompleted && "text-outline line-through",
                  )}
                >
                  <Checkbox
                    checked={task.isCompleted}
                    onCheckedChange={() => onToggleTask(plan.id, task.id)}
                    className="mt-0.5 border-outline-variant data-[state=checked]:border-primary data-[state=checked]:bg-primary"
                  />
                  <span>{task.title}</span>
                </label>
                {task.resources && task.resources.length > 0 && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pl-2">
                    {task.resources.map((r) => {
                      // Defensive: a bad type slipping through validation
                      // (or pre-validation rows) must not crash the board.
                      const meta = RESOURCE_META[r.type] ?? RESOURCE_META.other;
                      return (
                        <a
                          key={r.url}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
                          title={r.url}
                        >
                          <meta.icon size={11} />
                          {meta.label}: {r.label}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>

        {plan.status !== "mastered" && (
          <div className="flex flex-col gap-2 border-t border-outline-variant pt-3">
            {chatOpen ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                    <MessageSquareText size={13} className="text-primary" />
                    Adjust with AI
                  </span>
                  <button
                    type="button"
                    onClick={() => setChatOpen(false)}
                    aria-label="Close chat"
                    className="text-on-surface-variant transition-colors hover:text-on-surface"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded border border-outline-variant bg-surface-container p-2.5">
                  {messages.length === 0 && (
                    <p className="text-xs text-on-surface-variant">
                      Tell the AI how to change your roadmap — e.g. &quot;make it
                      shorter and add a project at the end&quot;.
                    </p>
                  )}
                  {messages.map((m, i) => (
                    <p
                      key={i}
                      className={cn(
                        "max-w-[85%] rounded px-2 py-1 text-xs",
                        m.role === "user"
                          ? "self-end bg-primary/15 text-on-surface"
                          : "self-start bg-surface-container-high text-on-surface-variant",
                      )}
                    >
                      {m.content}
                    </p>
                  ))}
                  {sending && (
                    <p className="flex items-center gap-2 self-start text-xs text-on-surface-variant">
                      <LoaderCircle size={12} className="animate-spin text-primary" />
                      Adjusting your roadmap…
                    </p>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                {chatError && (
                  <p className="text-xs text-error" role="alert">
                    {chatError}
                  </p>
                )}
                <div className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    placeholder="e.g., make it shorter and add a project"
                    aria-label="Message the AI about this roadmap"
                    disabled={sending}
                    className="border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-muted-foreground"
                  />
                  <Button
                    size="icon"
                    onClick={sendMessage}
                    disabled={!chatInput.trim() || sending}
                    aria-label="Send message"
                  >
                    <Send size={14} />
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-fit gap-1.5 border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/60 hover:text-primary"
                onClick={() => setChatOpen(true)}
              >
                <MessageSquareText size={14} />
                Adjust with AI
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Numbered stepper node — filled once the step is completed. */
function StepNode({
  index,
  completed,
}: {
  index: number;
  completed: boolean;
}) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-xs",
        completed
          ? "border-primary bg-primary text-on-primary"
          : "border-outline-variant bg-surface-container text-on-surface-variant",
      )}
    >
      {index + 1}
    </span>
  );
}
