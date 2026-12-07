"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthUser } from "@/lib/queries/user";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Records a Real User's consent (Hackathon T&Cs 16.1-16.3): the user affirms
 * their Real User agreed to use the Build and to appear in recordings/demo
 * material before using it. Stored as first-party evidence in
 * real_user_consents; the organiser can be shown this on request.
 */
export async function recordRealUserConsent(input: {
  realUserName: string;
  realUserEmail?: string;
  agreedToRecording: boolean;
  agreedToDemo: boolean;
}): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const name = input.realUserName.trim();
  if (!name) return { ok: false, error: "Real User name is required" };
  if (!input.agreedToRecording || !input.agreedToDemo) {
    return {
      ok: false,
      error: "Both consent confirmations must be checked to record",
    };
  }

  const email = input.realUserEmail?.trim().toLowerCase() || null;
  const { error } = await supabase
    .from("real_user_consents")
    .upsert(
      {
        user_id: user.id,
        real_user_name: name.slice(0, 120),
        real_user_email: email,
        agreed_to_recording: true,
        agreed_to_demo: true,
        consented_at: new Date().toISOString(),
      },
      { onConflict: "user_id,real_user_email" },
    );
  if (error) return { ok: false, error: error.message };

  revalidatePath("/settings");
  return { ok: true };
}

/**
 * Self-service data erasure: deletes every row the user owns, then the auth
 * account itself (service role — RLS stops applying once the user context is
 * gone). The user is signed out and redirected; nothing is recoverable, so
 * the client confirms twice before calling this.
 */
export async function deleteAccount(): Promise<ActionResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };

  const admin = createAdminClient();

  // User-owned rows first (checklist_tasks cascade via learning_plans FK).
  for (const table of ["checklist_tasks", "learning_plans", "saved_items", "real_user_consents"]) {
    const { error } = await admin.from(table).delete().eq("user_id", user.id);
    if (error) return { ok: false, error: `${table}: ${error.message}` };
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: error.message };

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/?deleted=1");
}
