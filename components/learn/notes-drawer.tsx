"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { LearningPlan } from "@/lib/types";

/**
 * Mock notes per plan topic — real notes will live in a notes field/column
 * once the backend adds one (see lib/types.ts flags).
 */
const MOCK_NOTES: Record<string, string> = {
  "DeepSeek-R1: Pure RL Reasoning": `## GRPO quick notes
- Outcome-based RL, no critic model
- Reward = group-relative advantage

\`\`\`bash
vllm serve deepseek-ai/DeepSeek-R1-Distill-Qwen-7B --port 8000
\`\`\``,
  "vllm-project/vllm-v2": `## Quickstart
\`\`\`bash
docker compose up -d vllm-prefill vllm-decode
\`\`\`
TTFT at 64 concurrency: **< 120ms**`,
  "Agentic GraphRAG Pipeline": `## Pipeline observations
- Entity router sends ~30% of queries to graph traversal
- Multi-hop recall **+38%**, added latency **~180ms**`,
  "eBPF Zero-Trust Mesh": `## Lab notes
\`\`\`bash
uname -r          # needs >= 6.1
cilium status     # verify sidecarless mesh
\`\`\``,
  "DINOv3: 7B Vision Backbone": `## Benchmark notes
Zero-shot 4K segmentation: **86.4 mIoU**`,
  "astral-sh/uv-deploy": `## Deterministic build
\`\`\`dockerfile
FROM astral-sh/uv-deploy:latest
COPY uv.lock ./
RUN uv sync --frozen
\`\`\``,
};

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
  const [saved, setSaved] = useState(false);

  const value = draft ?? (plan ? (MOCK_NOTES[plan.topic] ?? "") : "");

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setDraft(null);
        setSaved(false);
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
              setSaved(false);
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
            onClick={() => {
              setDraft(null);
              setSaved(true);
            }}
          >
            {saved ? "Saved ✓" : "Save Scratchpad"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
