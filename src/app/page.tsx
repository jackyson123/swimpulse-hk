import SwimPulseApp from "@/components/SwimPulseApp";
import { loadSwimFeed } from "@/lib/swim/feed";

export const revalidate = 3600;

export default async function Page() {
  const feed = await loadSwimFeed();
  return <SwimPulseApp feed={feed} serverNow={Date.now()} />;
}
