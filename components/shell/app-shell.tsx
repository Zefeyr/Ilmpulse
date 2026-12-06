import { Suspense } from "react";

import { Breadcrumb } from "@/components/shell/nav";
import {
  MobileNavData,
  SidebarNavData,
  TopBarActionsData,
} from "@/components/shell/nav-data";
import { SidebarShell } from "@/components/shell/sidebar";

export function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-surface text-on-surface">
      {/* Ambient spotlight behind the content area */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 55% 40% at 35% 0%, rgba(78,222,163,0.05), transparent 60%), radial-gradient(ellipse 45% 35% at 90% 90%, rgba(173,198,255,0.04), transparent 60%)",
        }}
      />
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-outline-variant bg-surface-container-lowest px-4 md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Suspense fallback={null}>
            <MobileNavData />
          </Suspense>
          <AppLogo />
          <div className="min-w-0 truncate">
            <Breadcrumb />
          </div>
        </div>
        <Suspense fallback={null}>
          <TopBarActionsData />
        </Suspense>
      </header>

      <div className="relative z-10 flex flex-1">
        <SidebarShell>
          <Suspense fallback={null}>
            <SidebarNavData />
          </Suspense>
        </SidebarShell>
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 md:px-6 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function AppLogo() {
  return (
    <span className="flex h-8 w-8 items-center justify-center rounded border border-primary/40 bg-surface-container-high text-primary">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
    </span>
  );
}
