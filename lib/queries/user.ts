// Current-user queries backed by live Supabase Auth.

import type { UserInfo } from "@/components/shell/nav";
import { createClient } from "@/lib/supabase/server";

/**
 * Resolves the signed-in user's display info from Supabase Auth.
 * Returns null when no session exists; callers decide how to render that.
 */
export async function getCurrentUser(): Promise<UserInfo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    return null;
  }

  const claims = data.claims as {
    email?: string;
    user_metadata?: {
      full_name?: string;
      name?: string;
      pdpa_accepted_at?: string;
    };
  };

  const name =
    claims.user_metadata?.full_name ??
    claims.user_metadata?.name ??
    claims.email?.split("@")[0] ??
    "User";

  return {
    name,
    initials: deriveInitials(name),
    email: claims.email ?? null,
    pdpaConsentAt: claims.user_metadata?.pdpa_accepted_at ?? null,
  };
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
