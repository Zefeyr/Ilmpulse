"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";

const STORAGE_KEY = "ilmpulse.sidebar-collapsed";

const SidebarCollapseContext = createContext(false);

export function useSidebarCollapsed() {
  return useContext(SidebarCollapseContext);
}

/**
 * Owns the sidebar <aside>, its collapsed state (persisted to
 * localStorage), and the edge-mounted expand/collapse affordance.
 * Server-rendered children (e.g. the async SidebarNavData) are passed
 * through as a slot so data fetching stays on the server.
 */
export function SidebarShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  // Hydration-safe: apply the stored preference after mount so server and
  // client render agree on the first paint.
  useEffect(() => {
    setCollapsed(localStorage.getItem(STORAGE_KEY) === "true");
  }, []);

  const toggle = () => {
    setCollapsed((prev) => {
      localStorage.setItem(STORAGE_KEY, String(!prev));
      return !prev;
    });
  };

  return (
    <SidebarCollapseContext.Provider value={collapsed}>
      <aside
        className={`group/sidebar sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 flex-col border-r border-outline-variant bg-surface-container-lowest transition-[width] duration-300 ease-out md:flex ${
          collapsed ? "w-14 px-2 py-5" : "w-56 px-3 py-5"
        }`}
      >
        <div className="flex flex-1 flex-col justify-between">{children}</div>

        {/* Edge-mounted collapse affordance — sits on the sidebar border */}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="absolute right-0 top-6 z-10 flex h-6 w-6 translate-x-1/2 items-center justify-center rounded-full border border-outline-variant bg-surface-container-high text-on-surface-variant opacity-0 shadow-sm transition-[opacity,color,rotate] duration-200 hover:text-on-surface group-hover/sidebar:opacity-100 focus-visible:opacity-100"
        >
          {collapsed ? (
            <ChevronsRight size={13} />
          ) : (
            <ChevronsLeft size={13} />
          )}
        </button>
      </aside>
    </SidebarCollapseContext.Provider>
  );
}
