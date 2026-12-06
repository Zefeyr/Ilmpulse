"use client";

import { useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";

import { savePlanNotes } from "@/app/actions/plans";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { LearningPlan } from "@/lib/types";

export function NotesDrawer({
  plan,
  open,
  onOpenChange,
}: {
  plan: LearningPlan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");
  const [, startTransition] = useTransition();

  // Database plans carry notes in learning_plans.notes (loaded with the plan);
  // demo/mock plans have none — the scratchpad starts empty for them.
  const value = draft ?? plan?.notes ?? "";

  const handleSave = () => {
    if (!plan) return;
    const isDbPlan = !plan.id.startsWith("plan-");
    if (!isDbPlan) {
      // Demo plan: keep session-only behavior but don't pretend it saved.
      setSaveState("error");
      return;
    }
    startTransition(async () => {
      const result = await savePlanNotes(plan.id, draft ?? "");
      setSaveState(result.ok ? "saved" : "error");
      if (result.ok) setDraft(null);
    });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setDraft(null);
        setSaveState("idle");
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-outline-variant bg-surface-container-low p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b border-outline-variant px-6 py-4">
          <SheetTitle className="font-display text-lg font-bold text-primary">
            {plan?.topic ?? "Notes"}
          </SheetTitle>
          <SheetDescription className="text-xs text-on-surface-variant">
            Personal Notes &amp; Snippets — markdown supported
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-3 px-6 py-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            Markdown Scratchpad
          </span>
          <textarea
            value={value}
            onChange={(e) => {
              setDraft(e.target.value);
              setSaveState("idle");
            }}
            rows={10}
            spellCheck={false}
            className="flex-1 resize-none rounded border border-outline-variant bg-surface-container-lowest p-3 font-mono text-xs text-on-surface outline-none focus:border-secondary"
            aria-label="Markdown scratchpad"
          />
          {value.trim() && (
            <div className="rounded border border-outline-variant bg-surface-container-lowest p-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
                Preview
              </span>
              <div className="prose prose-invert prose-sm mt-2 max-w-none text-xs [&_code]:rounded [&_code]:bg-surface-container-high [&_code]:px-1 [&_h2]:text-sm [&_p]:text-xs [&_pre]:bg-surface-container [&_pre]:text-xs">
                <ReactMarkdown>{value}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-outline-variant px-6 py-4">
          <Button
            className="w-full"
            disabled={saveState === "saved"}
            onClick={handleSave}
          >
            {saveState === "saved"
              ? "Saved ✓"
              : saveState === "error"
                ? "Sign in to save notes"
                : "Save Scratchpad"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
