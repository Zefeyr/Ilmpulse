// Current-user queries backed by live Supabase Auth.

import { cache } from "react";
import { io } from "next/cache";

import type { UserInfo } from "@/components/shell/nav";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

/**
 * Per-request dedupe of the Supabase Auth round-trip. getUser() is an
 * authenticated network call to the auth server; one render used to pay it
 * 4+ times in parallel branches (page, plans, saved items, shell). React's
 * cache() memoizes the promise per request, collapsing those calls to one
 * network roundtrip while keeping getUser() semantics.
 *
 * io() escapes the prerender shell: supabase.auth.getUser() internally reads
 * Date.now() (session-expiry check in __loadSession), which is unstable under
 * Cache Components. Session state is inherently per-request, so it belongs
 * after the dynamic escape; io() resolves immediately during real requests.
 */
export const getAuthUser = cache(async (): Promise<User | null> => {
  await io();
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  return auth?.user ?? null;
});

/**
 * Resolves the signed-in user's display info from Supabase Auth.
 *
 * Uses getUser() (authenticated round-trip to the auth server) rather than
 * getClaims() (decoded JWT snapshot): metadata changes made via updateUser
 * — e.g. the display-name editor in Settings — are reflected immediately,
 * while a JWT would keep serving stale claims until token refresh.
 *
 * Security posture is unchanged: the client is still constructed from
 * httpOnly session cookies, getUser() validates the token server-side
 * against Supabase Auth, and RLS continues to govern all data access.
 * Returns null when no session exists or validation fails; callers decide
 * how to render that.
 */
export async function getCurrentUser(): Promise<UserInfo | null> {
  const user = await getAuthUser();

  if (!user) {
    return null;
  }

  const metadata = user.user_metadata as {
    full_name?: string;
    name?: string;
    pdpa_accepted_at?: string;
  };

  const name =
    metadata.full_name ??
    metadata.name ??
    user.email?.split("@")[0] ??
    "User";

  return {
    name,
    initials: deriveInitials(name),
    email: user.email ?? null,
    pdpaConsentAt: metadata.pdpa_accepted_at ?? null,
  };
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
