import { Suspense } from "react";

import { AppShell } from "@/components/shell/app-shell";
import { getFeedItems } from "@/lib/queries/feed";
import { getSavedItemIds } from "@/lib/queries/saved-items";
import { getAuthUser } from "@/lib/queries/user";
import { SavedItemsProvider } from "@/lib/saved-items";

/**
 * Identity + saved ids stream inside Suspense (cookies-backed auth must not
 * block prerender). The identity key remounts the provider on account
 * switch, so one user's optimistic save state can never bleed into another's
 * vault. Anonymous users resolve to "anon" + an empty list.
 */
async function SavedState(props: {
  children: (state: { identity: string; savedIds: string[] }) => React.ReactNode;
}) {
  const [authUser, savedIds] = await Promise.all([
    getAuthUser(),
    getSavedItemIds(),
  ]);
  return props.children({
    identity: authUser?.id ?? "anon",
    savedIds,
  });
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // One provider above both /radar and /learn so saves survive navigation.
  const feedItems = await getFeedItems();
  return (
    <Suspense
      fallback={
        <SavedItemsProvider items={feedItems}>
          <AppShell>{children}</AppShell>
        </SavedItemsProvider>
      }
    >
      <SavedState>
        {({ identity, savedIds }) => (
          <SavedItemsProvider
            key={identity}
            items={feedItems}
            initiallySaved={savedIds}
          >
            <AppShell>{children}</AppShell>
          </SavedItemsProvider>
        )}
      </SavedState>
    </Suspense>
  );
}
