"use client";

import { Bookmark, BookmarkCheck, ExternalLink, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { KIND_META, KIND_OF, SOURCE_LABEL } from "@/components/radar/kind-meta";
import { cn } from "@/lib/utils";
import type { FeedItem, GlossaryTerm } from "@/lib/types";

/**
 * Mock glossary content per feed item — the AI-generated glossary is a
 * Member 2 (pipeline) deliverable; this mirrors the design mockups.
 */
const MOCK_GLOSSARY: Record<string, GlossaryTerm[]> = {
  "deepseek-r1": [
    { term: "GRPO", definition: "Group Relative Policy Optimization — outcome-based RL without a critic model." },
    { term: "Aha Moment", definition: "Emergent self-correction behavior observed during pure RL training." },
  ],
  "vllm-project/vllm-v2": [
    { term: "TTFT", definition: "Time To First Token — latency from request start to the first streamed token." },
    { term: "PagedAttention", definition: "KV-cache memory management inspired by OS virtual memory paging." },
  ],
  "agentic-graphrag": [
    { term: "Entity Router", definition: "Component that decides whether a query traverses the graph or hits vector search." },
    { term: "Community Summary", definition: "Precomputed cluster-level summaries that anchor graph context retrieval." },
  ],
  dinov3: [
    { term: "Gram-Anchoring", definition: "Regularization loss that stabilizes patch-feature Gram matrices across resolutions." },
    { term: "mIoU", definition: "Mean Intersection over Union — standard segmentation accuracy metric." },
  ],
  "tanstack/router-edge": [
    { term: "Streaming SSR", definition: "Server renders shell first and streams suspended route segments as they resolve." },
    { term: "Search-Param Schema", definition: "Typed validation for URL search params integrated with the router." },
  ],
  "ebpf-zero-trust-mesh": [
    { term: "eBPF", definition: "Linux kernel bytecode VM enabling safe in-kernel networking programs." },
    { term: "mTLS", definition: "Mutual TLS — both sides of a connection present certificates." },
  ],
  "astral-sh/uv-deploy": [
    { term: "OCI Layer", definition: "Open Container Image layer — the cached, content-addressed units of a Docker image." },
    { term: "Lockfile Hash", definition: "Content hash of the dependency lockfile used to key deterministic builds." },
  ],
  seccodebench: [
    { term: "BOLA", definition: "Broken Object Level Authorization — the top API vulnerability class." },
    { term: "Taint Graph", definition: "Data-flow analysis that tracks untrusted inputs to security-sensitive sinks." },
  ],
};

export function DetailDrawer({
  item,
  open,
  onOpenChange,
  onTogglePlan,
}: {
  item: FeedItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTogglePlan: (item: FeedItem) => void;
}) {
  if (!item) return null;

  const kind = KIND_OF[item.source];
  const meta = KIND_META[kind];
  const glossary = MOCK_GLOSSARY[item.externalId] ?? [];
  const bullets = item.summaryBullets;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto border-outline-variant bg-surface-container-low p-0 sm:max-w-lg"
      >
        <SheetHeader className="border-b border-outline-variant px-6 py-4">
          <span
            className={cn(
              "flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
              meta.chip,
            )}
          >
            <Sparkles size={13} />
            AI Breakdown
          </span>
          <SheetTitle className="font-display text-xl font-bold text-on-surface">
            {item.title}
          </SheetTitle>
          <SheetDescription className="text-xs text-on-surface-variant">
            {SOURCE_LABEL[item.source]} • {item.domains.join(", ")}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 px-4 py-5 sm:px-6">
          {bullets ? (
            <section className="flex flex-col gap-2 rounded-md border border-outline-variant bg-surface-container px-4 py-3">
              <h3 className="text-sm font-semibold text-on-surface">
                Structured AI Breakdown
              </h3>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                <strong className="font-semibold text-primary">Problem:</strong>{" "}
                {bullets.problem}
              </p>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                <strong className="font-semibold text-primary">
                  Core Innovation:
                </strong>{" "}
                {bullets.innovation}
              </p>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                <strong className="font-semibold text-primary">
                  Key Results:
                </strong>{" "}
                {bullets.results}
              </p>
            </section>
          ) : (
            <section className="rounded-md border border-outline-variant bg-surface-container px-4 py-3 text-xs text-on-surface-variant">
              Detailed AI breakdown for this item is being generated.
            </section>
          )}

          {glossary.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-on-surface">
                Key Terminology Glossary
              </h3>
              {glossary.map((term) => (
                <div
                  key={term.term}
                  className="flex flex-col gap-0.5 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2"
                >
                  <span className="font-mono text-xs font-semibold text-secondary">
                    {term.term}
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    {term.definition}
                  </span>
                </div>
              ))}
            </section>
          )}

          <div className="mt-auto flex items-center gap-2">
            <Button className="flex-1 gap-2" onClick={() => window.open(item.url, "_blank", "noopener,noreferrer")}>
              <ExternalLink size={15} />
              Open Original Source
            </Button>
            <Button
              variant={item.addedToPlan ? "outline" : "ghost"}
              size="icon"
              aria-pressed={item.addedToPlan}
              aria-label={item.addedToPlan ? "Saved" : "Save News"}
              title={item.addedToPlan ? "Saved" : "Save News"}
              className={cn(
                "h-9 w-9 shrink-0",
                item.addedToPlan &&
                  "border-primary bg-surface-container-high text-primary hover:bg-surface-container-high/80 hover:text-primary",
              )}
              onClick={() => onTogglePlan(item)}
            >
              {item.addedToPlan ? (
                <BookmarkCheck size={16} />
              ) : (
                <Bookmark size={16} />
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
