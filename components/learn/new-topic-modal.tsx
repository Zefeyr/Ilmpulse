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

export function NewTopicModal({
  open,
  onOpenChange,
  onGenerate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (topic: string) => void;
}) {
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);

  const handleGenerate = () => {
    const trimmed = topic.trim();
    if (!trimmed) return;
    setGenerating(true);
    // Future hook: POST /api/generate-checklist (Member 2's endpoint).
    // For now, close after a beat to simulate the request lifecycle.
    setTimeout(() => {
      setGenerating(false);
      setTopic("");
      onOpenChange(false);
      onGenerate(trimmed);
    }, 800);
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
            Enter a paper, repo, or concept. Ilmpulse auto-generates a 4-step
            study checklist and adds it to your board.
          </DialogDescription>
        </DialogHeader>
        <Input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          placeholder="e.g., Speculative Decoding with Medusa"
          className="border-outline-variant bg-surface-container-lowest text-on-surface placeholder:text-muted-foreground"
          aria-label="Custom topic"
        />
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={!topic.trim() || generating}>
            {generating ? "Generating..." : "Generate Checklist"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
