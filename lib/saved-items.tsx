"use client";

import { createContext, useContext, useMemo, useState } from "react";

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
 * Client-side shared save state: the radar's "Save News" button and the
 * Learning Hub Resource Vault read/write the same set. Client-only until
 * saved_items persistence lands — provider must wrap both /radar and /learn.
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

  const value = useMemo<SavedItemsContextValue>(() => {
    const toggleSave = (id: string) => {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    };
    return {
      savedIds,
      toggleSave,
      savedItems: items.filter((item) => savedIds.has(item.id)),
    };
  }, [items, savedIds]);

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
