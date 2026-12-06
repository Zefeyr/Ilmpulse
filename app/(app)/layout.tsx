import { Suspense } from "react";

import { AppShell } from "@/components/shell/app-shell";
import { getFeedItems } from "@/lib/queries/feed";
import { getSavedItemIds } from "@/lib/queries/saved-items";
import { SavedItemsProvider } from "@/lib/saved-items";

/**
 * Saved ids come from cookies-backed auth, which must not block prerender —
 * streamed inside Suspense so the shell paints immediately. Anonymous users
 * resolve to an empty list.
 */
async function SavedIds(props: { children: (ids: string[]) => React.ReactNode }) {
  const savedIds = await getSavedItemIds();
  return props.children(savedIds);
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // One provider above both /radar and /learn so saves survive navigation.
  const feedItems = await getFeedItems();
  return (
    <Suspense fallback={<SavedItemsProvider items={feedItems}><AppShell>{children}</AppShell></SavedItemsProvider>}>
      <SavedIds>
        {(savedIds) => (
          <SavedItemsProvider items={feedItems} initiallySaved={savedIds}>
            <AppShell>{children}</AppShell>
          </SavedItemsProvider>
        )}
      </SavedIds>
    </Suspense>
  );
}
