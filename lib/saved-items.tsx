"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { toggleSavedItem } from "@/app/actions/saved-items";
import type { FeedItem } from "@/lib/types";

interface SavedItemsContextValue {
  /** Feed item ids the user saved from the Tech Radar. */
  savedIds: Set<string>;
  toggleSave: (id: string) => void;
  /** Full feed items for every saved id (for vault / suggestion views). */
  savedItems: FeedItem[];
}

const SavedItemsContext = createContext<SavedItemsContextValue | null>(null);

/**
 * Shared save state for the radar's "Save News" button and the Learning Hub
 * Resource Vault. Writes go through the toggleSavedItem server action (RLS-
 * protected); unauthenticated users keep the previous client-only behavior —
 * the UI stays responsive and the server action is a no-op for them.
 */
export function SavedItemsProvider({
  items,
  initiallySaved,
  children,
}: {
  items: FeedItem[];
  initiallySaved?: string[];
  children: React.ReactNode;
}) {
  const [savedIds, setSavedIds] = useState<Set<string>>(
    () => new Set(initiallySaved ?? []),
  );

  const toggleSave = useCallback((id: string) => {
    // Optimistic flip so the bookmark feels instant. The write is NOT wrapped
    // in a transition: a pending transition defers navigations until it
    // completes, so clicking a sidebar link right after saving would stall
    // for the auth roundtrip + write. Fire-and-forget keeps navigation
    // instant; failures still revert the flip.
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    void toggleSavedItem(id).then((result) => {
      if (result.error) {
        // Revert the optimistic flip on failure (e.g. not signed in yet,
        // or the item vanished between render and write).
        setSavedIds((prev) => {
          const next = new Set(prev);
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
      }
    });
  }, []);

  const value = useMemo<SavedItemsContextValue>(() => {
    return {
      savedIds,
      toggleSave,
      savedItems: items.filter((item) => savedIds.has(item.id)),
    };
  }, [items, savedIds, toggleSave]);

  return (
    <SavedItemsContext.Provider value={value}>
      {children}
    </SavedItemsContext.Provider>
  );
}

export function useSavedItems(): SavedItemsContextValue {
  const ctx = useContext(SavedItemsContext);
  if (!ctx) {
    throw new Error("useSavedItems must be used within SavedItemsProvider");
  }
  return ctx;
}
