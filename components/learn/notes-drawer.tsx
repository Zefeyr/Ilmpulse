"use client";

import { useEffect, useState } from "react";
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

type SaveState = "idle" | "saving" | "saved" | "saved-device" | "error";

const notesKey = (planId: string) => `ilmpulse:notes:${planId}`;

/** Session/device-only notes for demo plans (ids prefixed "plan-"). */
function readLocalNotes(planId: string): string {
  try {
    return localStorage.getItem(notesKey(planId)) ?? "";
  } catch {
    return "";
  }
}

function writeLocalNotes(planId: string, notes: string): boolean {
  try {
    localStorage.setItem(notesKey(planId), notes);
    return true;
  } catch {
    return false;
  }
}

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
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const isDbPlan = plan ? !plan.id.startsWith("plan-") : false;

  // Reset when a different plan opens; demo plans load their device notes.
  useEffect(() => {
    if (open && plan && !isDbPlan) {
      setDraft(readLocalNotes(plan.id) || plan.notes || "");
      setSaveState("idle");
    }
    if (!open) {
      setDraft(null);
      setSaveState("idle");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan?.id]);

  const value = draft ?? plan?.notes ?? "";
  const dirty = draft !== null && draft !== (plan?.notes ?? "");

  const handleSave = () => {
    if (!plan) return;
    const notes = draft ?? "";

    if (!isDbPlan) {
      // Demo plan: persist on this device — honest "saved on this device"
      // feedback instead of a misleading error.
      setSaveState(writeLocalNotes(plan.id, notes) ? "saved-device" : "error");
      return;
    }

    setSaveState("saving");
    // Fire-and-forget (see learning-hub toggleTask): writes must not hold
    // the drawer or navigation hostage. The drawer keeps its own copy so
    // the text survives even if the user closes the sheet mid-write.
    void savePlanNotes(plan.id, notes).then((result) => {
      setSaveState(result.ok ? "saved" : "error");
      if (result.ok) setDraft(null);
    });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && plan && isDbPlan && dirty && saveState !== "saved") {
          // Closing with unsaved edits on a real plan: persist silently so
          // nothing is lost, rather than silently discarding.
          void savePlanNotes(plan.id, value);
        }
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
            disabled={saveState === "saving" || saveState === "saved" || saveState === "saved-device"}
            onClick={handleSave}
          >
            {saveState === "saving"
              ? "Saving…"
              : saveState === "saved"
                ? "Saved ✓"
                : saveState === "saved-device"
                  ? "Saved on this device ✓"
                  : saveState === "error"
                    ? "Couldn't save — try again"
                    : isDbPlan
                      ? "Save Scratchpad"
                      : "Save (this device)"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
