// Server components that fetch shell data and delegate rendering to the
// client components in nav.tsx. Wrapped in <Suspense> by app-shell.tsx so
// runtime API access (cookies) never blocks static prerendering.

import { SidebarNav, TopBarActions } from "@/components/shell/nav";
import { MobileNav } from "@/components/shell/mobile-nav";
import { getDigestStats } from "@/lib/queries/feed";
import { getPlanCount } from "@/lib/queries/plans";
import { getCurrentUser } from "@/lib/queries/user";

export async function SidebarNavData() {
  const [planCount, digest] = await Promise.all([
    getPlanCount(),
    getDigestStats(),
  ]);
  return <SidebarNav planCount={planCount} digest={digest} />;
}

export async function MobileNavData() {
  const [planCount, digest] = await Promise.all([
    getPlanCount(),
    getDigestStats(),
  ]);
  return <MobileNav planCount={planCount} digest={digest} />;
}

export async function TopBarActionsData() {
  const user = await getCurrentUser();
  return <TopBarActions user={user} />;
}
