/**
 * Viewport verification + screenshots for SwimPulse HK.
 *
 *   BASE=http://127.0.0.1:3433 OUT=../../work/swim/shots PREFIX=local node scripts/shoot.mjs
 *
 * Checks console/page errors, hydration warnings, horizontal overflow and key UI
 * elements at 1440×900, 980×1400 and 390×844, then saves screenshots.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE ?? "http://127.0.0.1:3433";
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

try {
  const res = await fetch(`${BASE}/api/swim`);
  const body = await res.json();
  const api = {
    status: res.status,
    pools: body.pools?.length ?? 0,
    beaches: body.beaches?.length ?? 0,
    source: body.source,
    counts: body.counts,
    cacheControl: res.headers.get("cache-control"),
    bytes: Number(res.headers.get("content-length") ?? 0),
  };
  console.log("API", JSON.stringify(api));
  if (api.status !== 200 || api.pools !== 46 || api.beaches !== 42) failed = true;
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

  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.getByTestId("result-count").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForSelector(".sp-pin", { timeout: 45_000 });
  await page.waitForTimeout(2600);

  // select the first card so the detail card is captured too
  const firstCard = page.locator('[data-testid^="card-pool-"], [data-testid^="card-beach-"]').first();
  await firstCard.click();
  await page.getByTestId("detail-card").waitFor({ state: "visible", timeout: 10_000 });
  await page.waitForTimeout(700);

  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const h1 = document.querySelector("header h1");
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflowX: doc.scrollWidth - doc.clientWidth,
      h1: h1?.textContent?.trim() ?? "",
      h1Visible: Boolean(h1 && h1.getBoundingClientRect().width > 0),
      cards: document.querySelectorAll('[data-testid^="card-pool-"], [data-testid^="card-beach-"]').length,
      pins: document.querySelectorAll(".sp-pin").length,
      stats: document.querySelectorAll('[data-testid^="stat-"]').length,
      detailVisible: Boolean(document.querySelector('[data-testid="detail-card"]')),
      mapHeight: document.querySelector(".sp-map")?.getBoundingClientRect().height ?? 0,
    };
  });

  const shotPath = resolve(OUT, `${PREFIX}-${t.name}.png`);
  await page.screenshot({ path: shotPath, fullPage: false });

  console.log(
    JSON.stringify({
      viewport: `${t.width}x${t.height}`,
      ...metrics,
      problems: problems.length,
      sampleProblems: problems.slice(0, 4),
      shot: shotPath,
    }),
  );
  summary.push({ t, metrics, problems, shotPath });
  if (problems.length > 0) failed = true;
  if (metrics.overflowX > 0) failed = true;
  if (!metrics.h1Visible || !metrics.h1.includes("香港泳池・泳灘實況通")) failed = true;
  await context.close();
}

await browser.close();
console.log(failed ? "RESULT: FAILED" : "RESULT: OK");
process.exit(failed ? 1 : 0);
