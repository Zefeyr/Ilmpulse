"use client";

import {
  Bookmark,
  BookmarkCheck,
  Clock,
  ExternalLink,
  Flame,
  Star,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  KIND_META,
  KIND_OF,
  SOURCE_LABEL,
} from "@/components/radar/kind-meta";
import { isFresh, isHot } from "@/components/radar/radar-board";
import { cn } from "@/lib/utils";
import type { FeedItem } from "@/lib/types";

export function FeedCard({
  item,
  featured = false,
  onOpenDetail,
  onTogglePlan,
}: {
  item: FeedItem;
  featured?: boolean;
  onOpenDetail: (item: FeedItem) => void;
  onTogglePlan: (item: FeedItem) => void;
}) {
  const kind = KIND_OF[item.source];
  const meta = KIND_META[kind];

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-md border bg-surface-container p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-outline hover:shadow-lg",
        featured && "border-glow card-glow border-transparent",
        !featured && item.kind === "repo" && "card-glow-blue",
        !featured && item.kind === "paper" && "card-glow",
      )}
    >
      <header className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "flex items-center gap-1.5 text-xs font-semibold",
            meta.text,
          )}
        >
          <meta.icon size={14} />
          {meta.label}
          {isHot(item) && (
            <span className="flex items-center gap-0.5 rounded-full bg-error/15 px-1.5 py-0.5 text-[10px] font-semibold text-error">
              <Flame size={10} />
              Hot
            </span>
          )}
          {isFresh(item) && (
            <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              NEW
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          aria-label={`Open details for ${item.title}`}
          className="flex h-7 w-7 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-on-surface"
        >
          <ExternalLink size={14} />
        </button>
      </header>

      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        className={cn(
          "text-left font-display text-lg font-bold leading-snug hover:underline",
          meta.text,
        )}
      >
        {item.title}
      </button>

      <MetaLine item={item} />

      {item.kind === "repo" && (
        <RepoBody item={item} />
      )}
      {item.kind === "paper" && item.summaryBullets && (
        <SummaryBox item={item} />
      )}
      {item.kind === "architecture" && (
        <ArchitectureBody item={item} />
      )}

      <TagRow item={item} />

      <footer className="mt-auto flex items-center justify-between gap-3">
        <StatRow item={item} />
        <PlanButton
          added={item.addedToPlan ?? false}
          onClick={() => onTogglePlan(item)}
        />
      </footer>
    </article>
  );
}

function MetaLine({ item }: { item: FeedItem }) {
  return (
    <p className="text-xs text-on-surface-variant">
      {SOURCE_LABEL[item.source]} • {formatDate(item.publishedAt)}
    </p>
  );
}

function RepoBody({ item }: { item: FeedItem }) {
  // Per-repo description: stored source description → AI bullets → fallback.
  const description =
    item.description ??
    item.summaryBullets?.results ??
    item.summaryBullets?.problem ??
    "Open the AI breakdown for the full analysis.";
  return (
    <>
      <p className="text-sm text-on-surface-variant">{description}</p>
      <div className="rounded border border-outline-variant bg-surface-container-low px-3 py-2">
        <p className="flex items-center gap-1.5 font-mono text-sm text-primary">
          <Star size={14} />
          {item.starVelocity}
        </p>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          {item.starTotal} • {item.language}
        </p>
      </div>
    </>
  );
}

function SummaryBox({ item }: { item: FeedItem }) {
  const bullets = item.summaryBullets!;
  return (
    <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface-container-high px-3 py-2.5 text-xs leading-relaxed text-on-surface-variant">
      <p>
        <strong className="font-semibold text-primary">Problem:</strong>{" "}
        {bullets.problem}
      </p>
      <p>
        <strong className="font-semibold text-primary">Innovation:</strong>{" "}
        {bullets.innovation}
      </p>
      <p>
        <strong className="font-semibold text-primary">Results:</strong>{" "}
        {bullets.results}
      </p>
    </div>
  );
}

function ArchitectureBody({ item }: { item: FeedItem }) {
  if (!item.flowNodes) return null;
  const [input, process, output] = item.flowNodes;
  return (
    <>
      <div className="flex items-center justify-center gap-2 rounded border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-mono text-xs">
        <span className="rounded bg-secondary-container/30 px-2 py-1 text-secondary">
          {input}
        </span>
        <span className="text-outline">→</span>
        <span className="rounded bg-tertiary-container/30 px-2 py-1 text-tertiary">
          {process}
        </span>
        <span className="text-outline">→</span>
        <span className="rounded bg-primary/15 px-2 py-1 text-primary">
          {output}
        </span>
      </div>
      {item.tradeOff && (
        <p className="text-xs italic text-on-surface-variant">
          {item.tradeOff}
        </p>
      )}
    </>
  );
}

function TagRow({ item }: { item: FeedItem }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {item.tags.map((tag) => (
        <Badge
          key={tag}
          variant="outline"
          className="border-outline-variant text-on-surface-variant"
        >
          #{tag}
        </Badge>
      ))}
    </div>
  );
}

function StatRow({ item }: { item: FeedItem }) {
  return (
    <div className="flex items-center gap-4 text-xs text-on-surface-variant">
      {item.planAdds !== undefined && (
        <span
          className={cn(
            "flex items-center gap-1",
            item.planAdds >= 60
              ? "font-semibold text-primary"
              : "text-on-surface-variant",
          )}
          title={`${item.planAdds} people saved this`}
        >
          <Users size={13} />
          {item.planAdds} saved
        </span>
      )}
      <span
        className="flex items-center gap-1"
        title={`Published ${formatDate(item.publishedAt)}`}
      >
        <Clock size={13} />
        {item.publishedLabel}
      </span>
    </div>
  );
}

function PlanButton({
  added,
  onClick,
}: {
  added: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant={added ? "outline" : "ghost"}
      size="icon"
      onClick={onClick}
      aria-pressed={added}
      aria-label={added ? "Saved" : "Save News"}
      title={added ? "Saved" : "Save News"}
      className={cn(
        "h-8 w-8 shrink-0",
        added &&
          "border-primary bg-surface-container-high text-primary hover:bg-surface-container-high/80 hover:text-primary",
      )}
    >
      {added ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
    </Button>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
