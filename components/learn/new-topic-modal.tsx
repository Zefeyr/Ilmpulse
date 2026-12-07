"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { TaskResource } from "@/lib/types";

/** Matches the server-side truncation in createPlan / generate-checklist. */
const MAX_TOPIC_LENGTH = 200;

export interface GeneratedStep {
  title: string;
  resources: TaskResource[];
}

export function NewTopicModal({
  open,
  onOpenChange,
  onGenerate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (topic: string, steps?: GeneratedStep[]) => void;
}) {
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/generate-checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: trimmed }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = (await res.json()) as { steps: GeneratedStep[] };
      setGenerating(false);
      setTopic("");
      onOpenChange(false);
      onGenerate(trimmed, data.steps);
    } catch {
      // Endpoint unavailable (no API key yet / not signed in): fall back to
      // the client-side template so the flow still completes.
      setGenerating(false);
      setTopic("");
      onOpenChange(false);
      onGenerate(trimmed);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-outline-variant bg-surface-container-low sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-on-surface">
            <Sparkles size={18} className="text-primary" />
            Generate Learning Roadmap
          </DialogTitle>
          <DialogDescription className="text-on-surface-variant">
            Enter a paper, repo, or concept. Ilmpulse generates a personal
            learning plan with a step-by-step roadmap and suggested study
            sources, and adds it to your board.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1">
          <Input
            value={topic}
            onChange={(e) =>
              setTopic(e.target.value.slice(0, MAX_TOPIC_LENGTH))
            }
            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
            placeholder="e.g., Speculative Decoding with Medusa"
            maxLength={MAX_TOPIC_LENGTH}
            className="border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-muted-foreground"
            aria-label="Learning plan topic"
          />
          <span
            className={cn(
              "self-end font-mono text-[11px]",
              topic.length >= MAX_TOPIC_LENGTH
                ? "text-error"
                : "text-on-surface-variant/70",
            )}
          >
            {topic.length}/{MAX_TOPIC_LENGTH}
          </span>
        </div>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={!topic.trim() || generating}>
            {generating ? "Generating..." : "Generate Learning Plan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
