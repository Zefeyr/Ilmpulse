// Saved-item bookmarks for the signed-in user. Returns an empty list for
// anonymous visitors (the client keeps its session-only behavior) or when
// Supabase is unconfigured, so callers never need to branch.

import { createClient } from "@/lib/supabase/server";
import { getAuthUser } from "@/lib/queries/user";

export async function getSavedItemIds(): Promise<string[]> {
  const user = await getAuthUser();
  if (!user) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_items")
    .select("feed_item_id")
    .eq("user_id", user.id);

  if (error || !data) return [];
  return data.map((row) => row.feed_item_id as string);
}
