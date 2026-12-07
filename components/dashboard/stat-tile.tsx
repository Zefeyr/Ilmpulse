"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Stat tile shared by the learning hub and the dashboard. */
export function StatTile({
  icon,
  label,
  value,
  valueClassName,
  hint,
  onClick,
  children,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
  hint?: string;
  onClick?: () => void;
  /** Optional child renders under the value (e.g. a progress bar). */
  children?: ReactNode;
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
