import { expect, test, type Page } from "@playwright/test";

const CARDS = '[data-testid^="card-pool-"], [data-testid^="card-beach-"]';

async function noOverflow(page: Page) {
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(m.sw, "no horizontal overflow").toBeLessThanOrEqual(m.cw);
}

test.describe("SwimPulse HK", () => {
  test("renders header, stats, 88 cards and 88 map pins with zero errors", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(`console: ${msg.text()}`);
    });
    page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));

    await page.goto("/");
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.locator(".sp-pin").first()).toBeVisible({ timeout: 30_000 });

    await expect(page.locator("header h1")).toContainText("香港泳池・泳灘實況通");
    await expect(page.locator("header")).toContainText("SwimPulse HK");

    await expect(page.getByTestId("stat-pools-value")).toHaveText("46");
    await expect(page.getByTestId("stat-heated-value")).toHaveText("30");
    await expect(page.getByTestId("stat-beaches-value")).toHaveText("42");
    await expect(page.getByTestId("stat-grade1-value")).toHaveText("4");

    await expect(page.locator(CARDS)).toHaveCount(88);
    await expect(page.locator(".sp-pin")).toHaveCount(88);
    await expect(page.getByTestId("result-count")).toContainText("88");
    await expect(page.getByTestId("weather-temp")).toContainText("°C");

    await noOverflow(page);
    expect(problems).toEqual([]);
  });

  test("filter pills, district jump and search narrow the list and the map", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.locator(".sp-pin").first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(600);

    // pools
    await page.getByTestId("filter-pool").click();
    await expect(page.locator(CARDS)).toHaveCount(46);
    await expect(page.locator('.sp-pin')).toHaveCount(46);
    await expect(page.locator(`${CARDS}[data-kind="pool"]`)).toHaveCount(46);

    // beaches
    await page.getByTestId("filter-beach").click();
    await expect(page.locator(CARDS)).toHaveCount(42);
    await expect(page.locator(`${CARDS}[data-kind="beach"]`)).toHaveCount(42);

    // grade 1 water
    await page.getByTestId("filter-grade1").click();
    await expect(page.locator(CARDS)).toHaveCount(4);
    await expect(page.locator(CARDS).first()).toContainText("良好");

    // heated winter pools
    await page.getByTestId("filter-heated").click();
    await expect(page.locator(CARDS)).toHaveCount(30);
    await expect(page.locator(CARDS).first()).toContainText("冬季暖水");

    // open now: count matches its pill count and every card shows the open badge
    await page.getByTestId("filter-openNow").click();
    const openPill = await page.getByTestId("filter-openNow").innerText();
    const openNum = Number(openPill.match(/(\d+)\s*$/)?.[1] ?? "0");
    expect(openNum).toBeGreaterThan(0);
    await expect(page.locator(CARDS)).toHaveCount(openNum);
    const firstStatus = page.locator('[data-testid^="status-"]').first();
    await expect(firstStatus).toHaveAttribute("data-state", "open");

    // back to all, then district jump
    await page.getByTestId("filter-all").click();
    await expect(page.locator(CARDS)).toHaveCount(88);
    await page.getByTestId("district-南區").click();
    await expect(page.locator('[data-testid^="card-pool-"]:not([data-district="南區"]), [data-testid^="card-beach-"]:not([data-district="南區"])')).toHaveCount(0);
    const southCards = await page.locator(CARDS).count();
    expect(southCards).toBeGreaterThan(10);
    await noOverflow(page);
    await page.getByTestId("district-all").click();
    await expect(page.locator(CARDS)).toHaveCount(88);

    // search (Cantonese/Chinese name)
    await page.getByTestId("search-input").fill("維多利亞");
    await expect(page.locator(CARDS)).toHaveCount(1);
    await expect(page.locator(CARDS).first()).toContainText("維多利亞公園游泳池");
    await page.getByTestId("search-input").fill("zzzz-nothing");
    await expect(page.getByTestId("empty-state")).toBeVisible();
    await page.getByTestId("search-clear").click();
    await expect(page.locator(CARDS)).toHaveCount(88);
  });

  test("detail card shows live status, timetable and favourites persist", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.locator(".sp-pin").first()).toBeVisible({ timeout: 30_000 });

    await page.getByTestId("search-input").fill("堅尼地城");
    await expect(page.locator(CARDS)).toHaveCount(1);
    await page.locator(CARDS).first().click();

    const detail = page.getByTestId("detail-card");
    await expect(detail).toBeVisible();
    await expect(detail.getByTestId("detail-name")).toContainText("堅尼地城游泳池");
    await expect(detail).toContainText("冬季暖水");
    await expect(detail).toContainText("每周大清潔");
    await expect(detail).toContainText("逢星期三");
    await expect(detail).toContainText("冬季時間表");
    await expect(detail.getByTestId("detail-status")).toBeVisible();
    await expect(detail.getByTestId("session-timeline")).toBeVisible();
    await expect(detail.getByTestId("maps-walking")).toHaveAttribute("href", /google\.com\/maps\/dir/);
    await expect(detail.getByTestId("official-link")).toHaveAttribute("href", /lcsd\.gov\.hk\/clpss\/tc\/webApp\/Swimming\.do/);

    // favourite from the detail card, close, reload → count persists
    await detail.getByTestId("detail-fav").click();
    await detail.getByTestId("detail-close").click();
    await expect(page.getByTestId("detail-card")).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.getByTestId("filter-fav")).toContainText("1");
    await page.getByTestId("filter-fav").click();
    await expect(page.locator(CARDS)).toHaveCount(1);

    // beach detail: graded beach shows Grade 1 + advisory
    await page.getByTestId("filter-beach").click();
    await page.getByTestId("search-input").fill("深水灣");
    await expect(page.locator(CARDS)).toHaveCount(1);
    await page.locator(CARDS).first().click();
    const bd = page.getByTestId("detail-card");
    await expect(bd.getByTestId("detail-grade")).toHaveAttribute("data-grade", "1");
    await expect(bd).toContainText("良好（一級）");
    await expect(bd).toContainText("評級公布");
    await expect(bd).toContainText("環保署提醒");
    await noOverflow(page);
  });

  test("language and theme toggles work and persist", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.locator(".sp-pin").first()).toBeVisible({ timeout: 30_000 });

    // EN
    await page.getByTestId("lang-toggle").click();
    await expect(page.getByTestId("filter-openNow")).toContainText("Open now");
    await expect(page.getByTestId("search-input")).toHaveAttribute("placeholder", /Search pools/);
    await expect(page.locator("header h1")).toContainText("香港泳池・泳灘實況通");
    await noOverflow(page);

    // dark
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // persists after reload
    await page.reload();
    await expect(page.getByTestId("result-count")).toBeVisible();
    await expect(page.getByTestId("filter-openNow")).toContainText("Open now");
    await expect(page.locator("html")).toHaveClass(/dark/);

    // back to Chinese + light
    await page.getByTestId("lang-toggle").click();
    await expect(page.getByTestId("filter-openNow")).toContainText("現正開放");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });
});
