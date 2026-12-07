"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  BookOpenText,
  Inbox,
  LayoutDashboard,
  Radio,
  Rss,
  Settings,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useSidebarCollapsed } from "@/components/shell/sidebar";
import { UserMenu } from "@/components/shell/user-menu";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Tech Radar", href: "/radar", icon: Radio },
  { label: "Learning Hub", href: "/learn", icon: BookOpenText, badge: true },
  { label: "Archived", href: "/archived", icon: Inbox },
  { label: "Settings", href: "/settings", icon: Settings },
] as const;

export interface DigestStats {
  papers: number;
  repos: number;
}

export interface UserInfo {
  name: string;
  initials: string;
  email: string | null;
  /** PDPA consent timestamp from auth metadata (settings display). */
  pdpaConsentAt?: string | null;
}

export function SidebarNav({
  planCount,
  digest,
}: {
  planCount: number;
  digest: DigestStats;
}) {
  const pathname = usePathname();
  const collapsed = useSidebarCollapsed();

  return (
    <nav
      className={cn(
        "flex flex-1 flex-col gap-1",
        collapsed && "items-center",
      )}
    >
      {NAV_ITEMS.map(({ label, href, icon: Icon, ...rest }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "relative flex items-center gap-3 rounded border px-3 py-2.5 text-sm",
              collapsed && "w-full justify-center px-0",
              active
                ? "border-outline-variant/60 bg-surface-container-high text-on-surface"
                : "border-transparent text-on-surface-variant hover:bg-surface-container-low",
            )}
          >
            <Icon size={18} className={cn(active && "text-primary")} />
            {!collapsed && <span className="flex-1">{label}</span>}
            {!collapsed && "badge" in rest && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">
                {planCount}
              </span>
            )}
            {collapsed && "badge" in rest && planCount > 0 && (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary"
                title={`${planCount} active plans`}
              />
            )}
          </Link>
        );
      })}
      <DigestCard digest={digest} collapsed={collapsed} />
    </nav>
  );
}

function DigestCard({
  digest,
  collapsed,
}: {
  digest: DigestStats;
  collapsed: boolean;
}) {
  if (collapsed) {
    return (
      <div
        className="mt-6 flex w-full justify-center rounded-md border border-outline-variant bg-surface-container-low p-2.5"
        title={`${digest.papers} papers & ${digest.repos} repos distilled today`}
      >
        <Rss size={16} className="text-primary" />
      </div>
    );
  }
  return (
    <div className="mt-6 rounded-md border border-outline-variant bg-surface-container-low p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-on-surface">
        <Rss size={16} className="text-primary" />
        Weekly Signal Digest
      </p>
      <p className="mt-1 text-xs text-on-surface-variant">
        {digest.papers} papers &amp; {digest.repos} repos distilled today.
      </p>
    </div>
  );
}

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/radar": "Tech Radar",
  "/learn": "Learning Hub",
  "/archived": "Archived",
  "/settings": "Settings",
};

export function Breadcrumb() {
  const pathname = usePathname();
  const title =
    PAGE_TITLES[pathname] ??
    (PAGE_TITLES[`/${pathname.split("/")[1]}`] ?? "Ilmpulse");
  return (
    <p className="text-sm text-on-surface-variant">
      Ilmpulse
      <span className="mx-2 text-outline">/</span>
      <span className="text-on-surface">{title}</span>
    </p>
  );
}

export function TopBarActions({ user }: { user: UserInfo | null }) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label="Notifications"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant hover:text-on-surface"
      >
        <Bell size={18} />
      </button>
      {user && <UserMenu user={user} />}
    </div>
  );
}
