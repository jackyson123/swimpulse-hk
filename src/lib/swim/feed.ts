import { fetchLiveFeed } from "./live";
import type { SwimFeed } from "./types";
import snapshotJson from "./snapshot.json";

export { FEED_REVALIDATE_SECONDS, EMPTY_RSS, fetchLiveFeed, makeCounts, withCounts } from "./live";

const bundled = snapshotJson as unknown as SwimFeed;

let lastGood: SwimFeed | null = null;

/** Live feed with in-memory last-good cache and bundled snapshot fallback. */
export async function loadSwimFeed(): Promise<SwimFeed> {
  try {
    const feed = await fetchLiveFeed();
    lastGood = feed;
    return feed;
  } catch (err) {
    console.error("[swimpulse] live feed failed, using fallback:", err instanceof Error ? err.message : String(err));
    if (lastGood) return { ...lastGood, source: "cached" };
    return { ...bundled, source: "snapshot" };
  }
}

export function getBundledSnapshot(): SwimFeed {
  return bundled;
}
