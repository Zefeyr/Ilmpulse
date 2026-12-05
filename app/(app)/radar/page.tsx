import { RadarBoard } from "@/components/radar/radar-board";
import { getFeedItems } from "@/lib/queries/feed";

export default async function RadarPage() {
  const items = await getFeedItems();

  return <RadarBoard items={items} />;
}
