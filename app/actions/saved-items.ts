"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";

export interface ToggleSaveResult {
  saved: boolean;
  error?: string;
}

/**
 * Adds or removes a feed-item bookmark for the signed-in user. Runs through
 * the user's own session so RLS enforces ownership; unauthenticated callers
 * get an explicit error rather than silent success.
 */
/**
 * Adds or removes a feed-item bookmark for the signed-in user. Runs through
 * the user's own session so RLS enforces ownership; unauthenticated callers
 * get an explicit error rather than silent success.
 *
 * No revalidatePath here: the radar UI updates optimistically via the
 * SavedItemsProvider, and /learn's saved-ids query is dynamic (uncached),
 * so it already re-resolves on the next navigation. Invalidating the page
 * on every toggle would thrash the shared feed cache and slow navigation.
 */
export async function toggleSavedItem(feedItemId: string): Promise<ToggleSaveResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return { saved: false, error: "unauthenticated" };
  }

  // Confirm the item exists (also guards against client-forged ids).
  const { data: item } = await supabase
    .from("feed_items")
    .select("id")
    .eq("id", feedItemId)
    .single();
  if (!item) {
    return { saved: false, error: "feed item not found" };
  }

  const { data: existing } = await supabase
    .from("saved_items")
    .select("id")
    .eq("user_id", auth.user.id)
    .eq("feed_item_id", feedItemId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("saved_items")
      .delete()
      .eq("id", existing.id);
    if (error) return { saved: true, error: error.message };
    return { saved: false };
  }

  const { error } = await supabase
    .from("saved_items")
    .insert({ user_id: auth.user.id, feed_item_id: feedItemId });
  if (error) return { saved: false, error: error.message };
  return { saved: true };
}
