import { Suspense } from "react";

import { Breadcrumb } from "@/components/shell/nav";
import { SidebarNavData, TopBarActionsData } from "@/components/shell/nav-data";

export function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6">
        <div className="flex items-center gap-3">
          <AppLogo />
          <Breadcrumb />
        </div>
        <Suspense fallback={null}>
          <TopBarActionsData />
        </Suspense>
      </header>

      <div className="flex flex-1">
        <aside className="sticky top-14 flex h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col justify-between border-r border-outline-variant bg-surface-container-lowest px-3 py-5">
          <Suspense fallback={null}>
            <SidebarNavData />
          </Suspense>
        </aside>
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-6 py-8">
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
