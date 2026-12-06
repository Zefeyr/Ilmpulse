import { AppShell } from "@/components/shell/app-shell";
import { getFeedItems } from "@/lib/queries/feed";
import { SavedItemsProvider } from "@/lib/saved-items";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // One provider above both /radar and /learn so saves survive navigation.
  const feedItems = await getFeedItems();
  return (
    <SavedItemsProvider
      items={feedItems}
      initiallySaved={feedItems
        .filter((i) => i.addedToPlan)
        .map((i) => i.id)}
    >
      <AppShell>{children}</AppShell>
    </SavedItemsProvider>
  );
}
