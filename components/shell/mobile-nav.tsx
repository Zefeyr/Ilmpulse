"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect } from "react";
import { Menu, Rss } from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * Mobile navigation: the desktop sidebar is hidden below md, so the topbar
 * hamburger opens the same nav list as a slide-in drawer. Closes itself on
 * route change (touch navigation should not leave the sheet open).
 */
const MOBILE_NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Tech Radar", href: "/radar" },
  { label: "Learning Hub", href: "/learn" },
  { label: "Archived", href: "/archived" },
  { label: "Settings", href: "/settings" },
] as const;

export function MobileNav({
  planCount,
  digest,
}: {
  planCount: number;
  digest: { papers: number; repos: number };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-outline-variant text-on-surface-variant transition-colors hover:text-on-surface md:hidden"
        >
          <Menu size={18} />
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 border-outline-variant bg-surface-container-lowest px-3 py-5"
      >
        <SheetHeader className="p-0">
          <SheetTitle className="px-2 font-display text-base text-on-surface">
            Ilmpulse
          </SheetTitle>
          <SheetDescription className="sr-only">
            Main navigation menu
          </SheetDescription>
        </SheetHeader>
        <nav className="mt-4 flex flex-1 flex-col gap-1">
          {MOBILE_NAV_ITEMS.map(({ label, href }) => {
            const active =
              pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded border px-3 py-2.5 text-sm",
                  active
                    ? "border-outline-variant/60 bg-surface-container-high text-on-surface"
                    : "border-transparent text-on-surface-variant hover:bg-surface-container-low",
                )}
              >
                {label}
                {href === "/learn" && planCount > 0 && (
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">
                    {planCount}
                  </span>
                )}
              </Link>
            );
          })}
          <div className="mt-6 rounded-md border border-outline-variant bg-surface-container-low p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-on-surface">
              <Rss size={16} className="text-primary" />
              Weekly Signal Digest
            </p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {digest.papers} papers &amp; {digest.repos} repos distilled
              today.
            </p>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
