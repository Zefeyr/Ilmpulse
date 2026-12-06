// Saved-item bookmarks for the signed-in user. Returns an empty list for
// anonymous visitors (the client keeps its session-only behavior) or when
// Supabase is unconfigured, so callers never need to branch.

import { createClient } from "@/lib/supabase/server";

export async function getSavedItemIds(): Promise<string[]> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) return [];

  const { data, error } = await supabase
    .from("saved_items")
    .select("feed_item_id")
    .eq("user_id", auth.user.id);

  if (error || !data) return [];
  return data.map((row) => row.feed_item_id as string);
}
