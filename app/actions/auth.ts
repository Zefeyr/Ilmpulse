"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

/**
 * Signs the user out on the server (clearing session cookies in the
 * response) and lands on the login page. Server-side signout prevents a
 * stale cached copy of a protected page from surviving logout.
 */
export async function logout(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/auth/login");
}
