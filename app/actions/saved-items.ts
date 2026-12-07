"use server";

import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/queries/user";

export interface ToggleSaveResult {
  saved: boolean;
  error?: string;
}

/**
 * Adds or removes a feed-item bookmark for the signed-in user. Runs through
 * the user's own session so RLS enforces ownership; unauthenticated callers
 * get an explicit error rather than silent success.
 *
 * No revalidatePath, and a minimal number of round trips: the radar UI
 * updates optimistically via the SavedItemsProvider, and /learn's saved-ids
 * query is dynamic (uncached), so it already re-resolves on the next
 * navigation. Item existence relies on the saved_items.feed_item_id FK
 * instead of a pre-SELECT (a forged id fails the insert harmlessly).
 */
export async function toggleSavedItem(feedItemId: string): Promise<ToggleSaveResult> {
  const supabase = await createClient();
  const user = await getAuthUser();
  if (!user) {
    return { saved: false, error: "unauthenticated" };
  }

  // Unsave: composite-key delete, no pre-select needed.
  const del = await supabase
    .from("saved_items")
    .delete()
    .eq("user_id", user.id)
    .eq("feed_item_id", feedItemId)
    .select("id");
  if (del.data && del.data.length > 0) {
    return { saved: false };
  }

  // Save: upsert with ignoreDuplicates so a double-save stays a no-op.
  // FK violation (23503) means the feed item doesn't exist.
  const ins = await supabase
    .from("saved_items")
    .upsert(
      { user_id: user.id, feed_item_id: feedItemId },
      { onConflict: "user_id,feed_item_id", ignoreDuplicates: true },
    );
  if (ins.error) {
    if (ins.error.code === "23503") {
      return { saved: false, error: "feed item not found" };
    }
    return { saved: false, error: ins.error.message };
  }
  return { saved: true };
}
