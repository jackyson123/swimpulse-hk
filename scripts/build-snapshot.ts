/**
 * Regenerate src/lib/swim/snapshot.json from the live official sources:
 *   LCSD public swimming pool detail page (TC + EN), LCSD facility GeoJSON,
 *   EPD beach water quality RSS (TC + EN), HKO rhrread + warnsum (TC + EN).
 *
 *   npm run snapshot
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fetchLiveFeed } from "../src/lib/swim/live";

async function main() {
  const feed = await fetchLiveFeed();
  const out = resolve(process.cwd(), "src/lib/swim/snapshot.json");
  const snapshot = { ...feed, source: "snapshot" as const };
  writeFileSync(out, JSON.stringify(snapshot), "utf8");
  const bytes = JSON.stringify(snapshot).length;
  console.log(
    `snapshot written: ${out}\n  pools=${feed.pools.length} (winterOpen=${feed.counts.winterOpenPools}, heated=${feed.counts.heatedPools})\n  beaches=${feed.beaches.length} (graded=${feed.counts.gradedBeaches}, grade1=${feed.counts.grade1Beaches})\n  weather=${feed.weather ? `${feed.weather.temperatureC}°C UV ${feed.weather.uvIndex}` : "none"}\n  poolsRevised=${feed.poolsRevisedTc || "?"} gradingPublished=${feed.gradingPublishedAt ?? "?"}\n  size=${(bytes / 1024).toFixed(1)} KB`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
