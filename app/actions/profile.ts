"use server";

// Profile/account writes for the signed-in user. Everything runs through
// the user's own session (RLS-safe); no service-role client here.

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

const MAX_NAME_LENGTH = 60;
const MIN_PASSWORD_LENGTH = 8;

/** Updates the signed-in user's display name (auth user_metadata.full_name). */
export async function updateDisplayName(name: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };

  const trimmed = name.trim().slice(0, MAX_NAME_LENGTH);
  if (!trimmed) return { ok: false, error: "name required" };

  const { error } = await supabase.auth.updateUser({
    data: { full_name: trimmed },
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Changes the signed-in user's password (session-based update). */
export async function changePassword(newPassword: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return { ok: false, error: "unauthenticated" };

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: "password must be at least 8 characters" };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { ok: false, error: error.message };

  return { ok: true };
}
