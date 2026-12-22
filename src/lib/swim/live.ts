import { SOURCES } from "./constants";
import {
  buildBeaches,
  buildPools,
  parseBeachRss,
  parseLcsdDetails,
  parseWeather,
  rssDateToIso,
  type BeachRss,
} from "./parse";
import type { Beach, Pool, SwimFeed } from "./types";

export const FEED_REVALIDATE_SECONDS = 3600;

const UA = "SwimPulseHK/1.0 (+https://swimpulse-hk.vercel.app)";
const TIMEOUT_MS = 12_000;

async function getText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { accept: "*/*", "user-agent": UA },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${url} responded ${res.status}`);
  return res.text();
}

async function getJson(url: string): Promise<unknown> {
  return JSON.parse(await getText(url));
}

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (err) {
    console.error("[swimpulse] upstream failure:", err instanceof Error ? err.message : String(err));
    return null;
  }
}

export const EMPTY_RSS: BeachRss = { items: [], pubDate: "" };

export function extractRevised(tcHtml: string, enHtml: string): { tc: string; en: string } {
  const tc = tcHtml.match(/修訂日期\s*[:：]?\s*([0-9]{4}年[0-9]{1,2}月[0-9]{1,2}日)/)?.[1] ?? "";
  const en = enHtml.match(/Last revision date\s*[:：]?\s*([0-9]{1,2}\s+[A-Za-z]+,\s*[0-9]{4})/i)?.[1] ?? "";
  return { tc, en };
}

export function makeCounts(pools: Pool[], beaches: Beach[]): SwimFeed["counts"] {
  return {
    pools: pools.length,
    winterOpenPools: pools.filter((p) => p.winterOpen).length,
    heatedPools: pools.filter((p) => p.heated).length,
    beaches: beaches.length,
    gradedBeaches: beaches.filter((b) => b.grade !== null).length,
    grade1Beaches: beaches.filter((b) => b.grade === 1).length,
  };
}

export function withCounts(feed: Omit<SwimFeed, "counts">): SwimFeed {
  return { ...feed, counts: makeCounts(feed.pools, feed.beaches) };
}

/** Fetch and parse every upstream live. Throws when a core source is unavailable. */
export async function fetchLiveFeed(): Promise<SwimFeed> {
  const [tcHtml, enHtml, poolsGeoText, beachesGeoText, rssTcText, rssEnText, rhrTc, rhrEn, warnTc, warnEn] = await Promise.all([
    getText(SOURCES.poolsDetailTc),
    getText(SOURCES.poolsDetailEn),
    getText(SOURCES.poolsGeo),
    getText(SOURCES.beachesGeo),
    getText(SOURCES.beachRssTc),
    getText(SOURCES.beachRssEn),
    safe(getJson(SOURCES.hkoRhrTc)),
    safe(getJson(SOURCES.hkoRhrEn)),
    safe(getJson(SOURCES.hkoWarnTc)),
    safe(getJson(SOURCES.hkoWarnEn)),
  ]);

  const details = parseLcsdDetails(tcHtml, enHtml, { tc: SOURCES.poolsDetailTc, en: SOURCES.poolsDetailEn });
  if (details.length === 0) throw new Error("LCSD pool detail page returned no pools");
  const pools = buildPools(details, JSON.parse(poolsGeoText), { tc: SOURCES.poolsDetailTc, en: SOURCES.poolsDetailEn });
  const rssTc = parseBeachRss(rssTcText);
  const rssEn = parseBeachRss(rssEnText);
  const beaches = buildBeaches(JSON.parse(beachesGeoText), rssTc, rssEn);
  const weather = rhrTc && rhrEn ? parseWeather(rhrTc, rhrEn, warnTc ?? {}, warnEn ?? {}) : null;
  const revised = extractRevised(tcHtml, enHtml);
  const published = rssDateToIso(rssTc.pubDate) ?? beaches.find((b) => b.gradedAt)?.gradedAt ?? null;

  return withCounts({
    generatedAt: new Date().toISOString(),
    poolsRevisedTc: revised.tc,
    poolsRevisedEn: revised.en,
    gradingPublishedAt: published,
    source: "live",
    pools,
    beaches,
    weather,
  });
}
