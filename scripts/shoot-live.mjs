/**
 * Live verification for the deployed SwimPulse HK site across three viewports.
 * Checks API + UI, console/page errors, hydration warnings, horizontal overflow,
 * map tiles and key elements, then saves screenshots.
 *
 *   BASE=https://swimpulse-hk.vercel.app OUT=downloads PREFIX=swimpulse-hk node scripts/shoot-live.mjs
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE ?? "https://swimpulse-hk.vercel.app";
const OUT = resolve(process.env.OUT ?? "../../downloads");
const PREFIX = process.env.PREFIX ?? "swimpulse-hk";
const HYDRATION_PATTERN = /hydrat|did not match|server-rendered|Text content does not match/i;

const targets = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 980, height: 1400 },
  { name: "mobile", width: 390, height: 844 },
];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const summary = [];
let failed = false;

// ---- API check ----
try {
  const res = await fetch(`${BASE}/api/swim`);
  const body = await res.json();
  const api = {
    status: res.status,
    pools: body.pools?.length ?? 0,
    beaches: body.beaches?.length ?? 0,
    graded: body.beaches?.filter((b) => b.grade !== null).length ?? 0,
    source: body.source,
    counts: body.counts,
    weather: body.weather ? { temp: body.weather.temperatureC, uv: body.weather.uvIndex, warnings: body.weather.warnings?.length ?? 0 } : null,
    cacheControl: res.headers.get("cache-control"),
    xVercelId: res.headers.get("x-vercel-id"),
    xSource: res.headers.get("x-swimpulse-source"),
    bytes: Number(res.headers.get("content-length") ?? 0),
  };
  console.log("API", JSON.stringify(api));
  if (api.status !== 200 || api.pools !== 46 || api.beaches !== 42) failed = true;
  if (api.xVercelId && !api.xVercelId.includes("hkg1")) {
    console.log("REGION WARNING: x-vercel-id is not hkg1 →", api.xVercelId);
  }
} catch (err) {
  console.log("API FAILED", err instanceof Error ? err.message : String(err));
  failed = true;
}

for (const t of targets) {
  const context = await browser.newContext({
    viewport: { width: t.width, height: t.height },
    locale: "zh-HK",
    timezoneId: "Asia/Hong_Kong",
    deviceScaleFactor: 2,
    isMobile: t.width < 700,
    hasTouch: t.width < 1000,
  });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
    if (msg.type() === "warning" && HYDRATION_PATTERN.test(msg.text())) problems.push(`hydration: ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));

  const res = await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByTestId("result-count").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForSelector(".sp-pin", { timeout: 45_000 });
  await page.waitForTimeout(3000);

  // open the first card so the detail card is part of the screenshot
  await page.locator('[data-testid^="card-pool-"], [data-testid^="card-beach-"]').first().click();
  await page.getByTestId("detail-card").waitFor({ state: "visible", timeout: 10_000 });
  await page.waitForTimeout(900);

  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const h1 = document.querySelector("header h1");
    const rect = h1?.getBoundingClientRect();
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      pins: document.querySelectorAll(".sp-pin").length,
      tiles: document.querySelectorAll(".leaflet-tile-loaded").length,
      cards: document.querySelectorAll('[data-testid^="card-pool-"], [data-testid^="card-beach-"]').length,
      resultText: document.querySelector('[data-testid="result-count"]')?.textContent ?? "",
      brand: h1?.textContent?.trim() ?? "",
      brandLeft: rect ? Math.round(rect.left) : -1,
      brandTop: rect ? Math.round(rect.top) : -1,
      detailVisible: Boolean(document.querySelector('[data-testid="detail-card"]')),
      sourceBadge: document.querySelector('[data-testid="source-badge"]')?.textContent ?? "",
      title: document.title,
    };
  });

  const status = res?.status() ?? 0;
  const overflow = metrics.scrollWidth > metrics.clientWidth + 1;
  const ok =
    status === 200 &&
    problems.length === 0 &&
    !overflow &&
    metrics.brand === "香港泳池・泳灘實況通" &&
    metrics.cards === 88 &&
    metrics.pins === 88 &&
    metrics.detailVisible;
  if (!ok) failed = true;

  const shot = resolve(OUT, `${PREFIX}-${t.name}.png`);
  await page.screenshot({ path: shot, fullPage: false });
  const row = { viewport: `${t.width}x${t.height}`, name: t.name, status, ok, overflow, problems: problems.length, sample: problems.slice(0, 3), shot, ...metrics };
  summary.push(row);
  console.log(JSON.stringify(row));
  await context.close();
}

await browser.close();
console.log(failed ? "LIVE CHECK: FAILED" : "LIVE CHECK: ALL OK");
process.exit(failed ? 1 : 0);
