import { NextResponse } from "next/server";
import { FEED_REVALIDATE_SECONDS, loadSwimFeed } from "@/lib/swim/feed";

/**
 * SwimPulse HK live feed: LCSD pool timetables, EPD beach grading RSS, HKO weather.
 * Revalidated hourly; if an upstream fails, the in-memory last-good copy or the
 * bundled snapshot.json is served instead so the UI never breaks.
 */
export const revalidate = 3600;
export const dynamic = "force-static";

export async function GET() {
  const feed = await loadSwimFeed();
  return NextResponse.json(feed, {
    status: 200,
    headers: {
      "cache-control": `public, s-maxage=${FEED_REVALIDATE_SECONDS}, stale-while-revalidate=1800`,
      "x-swimpulse-source": feed.source,
    },
  });
}
