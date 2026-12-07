"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileText,
  Flame,
  Network,
  Radio,
  Sparkles,
  Star,
} from "lucide-react";

import { DetailDrawer } from "@/components/radar/detail-drawer";
import {
  KIND_META,
  KIND_OF,
  SOURCE_LABEL,
} from "@/components/radar/kind-meta";
import { cn } from "@/lib/utils";
import type { FeedItem } from "@/lib/types";

const AUTO_ADVANCE_MS = 5000;

/**
 * Domain tint palette — each news gets a background wash derived from its
 * primary domain, so every slide "has its own suitable background" without
 * any image generation.
 */
const DOMAIN_TINTS: Record<string, { wash: string; glyph: string; accent: string }> = {
  LLMs: {
    wash: "rgba(78,222,163,0.14)",
    glyph: "rgba(78,222,163,0.10)",
    accent: "text-primary",
  },
  DevOps: {
    wash: "rgba(173,198,255,0.14)",
    glyph: "rgba(173,198,255,0.10)",
    accent: "text-secondary",
  },
  "Web Dev": {
    wash: "rgba(5,102,217,0.10)",
    glyph: "rgba(5,102,217,0.09)",
    accent: "text-secondary",
  },
  "Computer Vision": {
    wash: "rgba(208,188,255,0.13)",
    glyph: "rgba(208,188,255,0.10)",
    accent: "text-tertiary",
  },
  Cybersecurity: {
    wash: "rgba(255,180,171,0.10)",
    glyph: "rgba(255,180,171,0.08)",
    accent: "text-error",
  },
};

const FALLBACK_TINT = DOMAIN_TINTS.LLMs;

/**
 * Dashboard hero: the week's top signals as fixed-height editorial slides.
 * Each slide crossfades (fade + drift) over the previous one, with a
 * data-driven background — domain-tinted wash, large faint kind glyph, and
 * a dot pattern — so every news has its own suitable backdrop. Auto-advances
 * every 5s, pausing on hover/focus and while the breakdown drawer is open;
 * respects prefers-reduced-motion. Hidden on a fresh install.
 */
export function WeeklyNews({ items }: { items: FeedItem[] }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<FeedItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Largest star velocity this week — normalizes the repo velocity bar.
  const maxVelocity = useMemo(() => {
    return Math.max(
      ...items.map((i) =>
        i.starVelocity ? parseInt(i.starVelocity.replace(/\D/g, ""), 10) : 0,
      ),
      1,
    );
  }, [items]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const autoAdvance = !reducedMotion && !paused && !drawerOpen;
  useEffect(() => {
    if (!autoAdvance || items.length < 2) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % items.length),
      AUTO_ADVANCE_MS,
    );
    return () => clearInterval(timer);
  }, [autoAdvance, items.length]);

  const openDetail = (item: FeedItem) => {
    setSelected(item);
    setDrawerOpen(true);
  };

  if (items.length === 0) {
    // Fresh users see an onboarding hero instead of a silently missing one.
    return (
      <section
        className="flex flex-col items-center gap-2 rounded-md border border-dashed border-outline-variant bg-surface-container-low px-6 py-12 text-center"
        aria-label="Top weekly news"
      >
        <Radio size={24} className="text-on-surface-variant" />
        <p className="text-sm font-medium text-on-surface">
          No signals this week yet
        </p>
        <p className="max-w-sm text-xs text-on-surface-variant">
          Once the pipeline publishes its weekly picks, the top signals appear
          here. Meanwhile, explore what&apos;s already trending.
        </p>
        <a
          href="/radar"
          className="mt-1 flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
        >
          Browse the Tech Radar
          <ArrowRight size={12} />
        </a>
      </section>
    );
  }
  const item = items[index];
  const kind = KIND_OF[item.source];
  const activeTint = DOMAIN_TINTS[item.domains[0] ?? ""] ?? FALLBACK_TINT;
  const ActiveGlyph =
    kind === "paper" ? FileText : kind === "repo" ? Code2 : Network;

  return (
    <section
      className="anim-enter relative overflow-hidden rounded-md border border-outline-variant bg-surface-container p-6 md:p-8"
      aria-label="Top weekly news"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Whole-container background: wash + dots + glyph of the ACTIVE item */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-all duration-700 ease-out"
        style={{
          background: `radial-gradient(ellipse 70% 90% at 80% 15%, ${activeTint.wash}, transparent 70%)`,
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.12] transition-all duration-700"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      />
      <ActiveGlyph
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-8 -top-8 h-52 w-52 rotate-12 transition-all duration-700",
          activeTint.accent,
        )}
        style={{ opacity: 0.45 }}
        strokeWidth={1}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: activeTint.glyph }}
      />

      {/* Header + controls */}
      <div className="relative flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-on-surface">
          <Sparkles size={18} className="text-primary" />
          Top Weekly News
          <span className="hidden text-xs font-medium text-on-surface-variant md:inline">
            highest-rated signals from the last 7 days
          </span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setIndex((i) => (i - 1 + items.length) % items.length)
            }
            aria-label="Previous news"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-container-low text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % items.length)}
            aria-label="Next news"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-container-low text-on-surface-variant transition-colors hover:border-outline hover:text-on-surface"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Fixed-height slide stage: all slides stacked, crossfade between */}
      <div className="relative mt-5 h-[380px] overflow-hidden rounded-md md:h-[320px]">
        {items.map((item, i) => (
          <Slide
            key={item.id}
            item={item}
            active={i === index}
            maxVelocity={maxVelocity}
            onOpen={() => openDetail(item)}
          />
        ))}
      </div>

      {/* Dots + counter */}
      <div className="mt-5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {items.map((it, i) => (
            <button
              key={it.id}
              type="button"
              aria-label={`Go to news ${i + 1}`}
              onClick={() => setIndex(i)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === index
                  ? "w-6 bg-primary"
                  : "w-1.5 bg-surface-container-highest hover:bg-outline",
              )}
            />
          ))}
        </div>
        <span className="font-mono text-xs text-on-surface-variant">
          {index + 1} / {items.length}
        </span>
      </div>

      <DetailDrawer
        item={selected}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onTogglePlan={() => {}}
      />
    </section>
  );
}

/** One editorial slide, stacked for crossfade. Transparent over the
    section's shared backdrop — panels carry their own chip treatment. */
function Slide({
  item,
  active,
  maxVelocity,
  onOpen,
}: {
  item: FeedItem;
  active: boolean;
  maxVelocity: number;
  onOpen: () => void;
}) {
  const kind = KIND_OF[item.source];
  const meta = KIND_META[kind];

  return (
    <div
      aria-hidden={!active}
      className={cn(
        "absolute inset-0 flex flex-col overflow-hidden transition-all duration-700 ease-out",
        active
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      {/* Content */}
      <div
        className={cn(
          "relative flex h-full flex-col gap-4 p-6 md:flex-row md:items-center md:gap-8",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold",
                meta.chip,
              )}
            >
              <meta.icon size={12} />
              {meta.label}
            </span>
            <span className="font-mono text-xs text-on-surface-variant">
              {SOURCE_LABEL[item.source]} • {item.publishedLabel}
            </span>
            {item.aiScore !== undefined && (
              <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                <Sparkles size={11} />
                AI {item.aiScore}/10
              </span>
            )}
            {(item.planAdds ?? 0) >= 60 && (
              <span className="flex items-center gap-1 rounded-full bg-error/15 px-2.5 py-1 text-xs font-semibold text-error">
                <Flame size={11} />
                Hot
              </span>
            )}
          </div>
          <h3 className="line-clamp-2 font-display text-2xl font-bold leading-tight text-on-surface md:text-3xl">
            {item.title}
          </h3>
          <p className="line-clamp-3 text-sm leading-relaxed text-on-surface-variant">
            {item.description ??
              item.summaryBullets?.results ??
              item.summaryBullets?.problem ??
              item.tradeOff ??
              "Open the AI breakdown for the full analysis."}
          </p>
        </div>

        {/* Kind infographic panel — papers skip it (drawer has the full
            breakdown; the panel overflowed the fixed stage) */}
        {kind !== "paper" && (
          <div className="w-full shrink-0 md:w-72">
            <KindInfographic item={item} maxVelocity={maxVelocity} />
          </div>
        )}
      </div>

      {/* Click layer (below infographic content interactions) */}
      {active && (
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 cursor-pointer"
          aria-label={`Open AI breakdown for ${item.title}`}
        />
      )}
    </div>
  );
}

/** Right-side infographic panel — different data shape per item kind.
    (Papers render no panel: the headline + summary carry the slide.) */
function KindInfographic({
  item,
  maxVelocity,
}: {
  item: FeedItem;
  maxVelocity: number;
}) {
  const kind = KIND_OF[item.source];

  if (kind === "repo") {
    const velocityNum = item.starVelocity
      ? parseInt(item.starVelocity.replace(/\D/g, ""), 10)
      : 0;
    const pct = Math.min(100, Math.round((velocityNum / maxVelocity) * 100));
    return (
      <div className="flex max-h-full flex-col gap-3 overflow-hidden rounded-md border border-outline-variant bg-surface-container/80 p-4 backdrop-blur-sm">
        <div className="flex items-baseline gap-2">
          <Star size={20} className="text-primary" />
          <span className="font-display text-3xl font-bold text-primary">
            {item.starVelocity ?? "—"}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-highest">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-on-surface-variant">
          {item.starTotal ?? ""} {item.language ? `• ${item.language}` : ""}
        </p>
      </div>
    );
  }

  // News/architecture: flow-node chain when present, else tag cloud.
  return (
    <div className="max-h-full overflow-hidden rounded-md border border-outline-variant bg-surface-container/80 p-4 backdrop-blur-sm">
      {item.flowNodes ? (
        <div className="flex flex-col items-center gap-1.5 py-1">
          {item.flowNodes.map((node, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span
                className={cn(
                  "rounded-full border px-3 py-1 font-mono text-xs",
                  i === 0 && "border-secondary/40 bg-secondary-container/20 text-secondary",
                  i === 1 && "border-tertiary/40 bg-tertiary-container/20 text-tertiary",
                  i === 2 && "border-primary/40 bg-primary/10 text-primary",
                )}
              >
                {node}
              </span>
              {i < item.flowNodes!.length - 1 && (
                <span aria-hidden className="text-outline">
                  ↓
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-surface-container-high px-2.5 py-1 text-xs text-on-surface-variant"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
