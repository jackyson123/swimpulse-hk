import { describe, expect, it } from "vitest";
import feedJson from "../src/lib/swim/snapshot.json";
import { parseBeachRss, parseCellTc, parseGradesEn, parseGradesTc, parseRangeTc } from "../src/lib/swim/parse";
import {
  clockEn,
  daySchedule,
  effectiveCleaningWeekday,
  findNextOpening,
  formatCountdown,
  getPoolStatus,
  hhmm,
  hkParts,
  openingLabel,
} from "../src/lib/swim/schedule";
import type { Pool, SwimFeed } from "../src/lib/swim/types";

const feed = feedJson as unknown as SwimFeed;
const pool = (prefix: string): Pool => {
  const p = feed.pools.find((x) => x.nameTc.startsWith(prefix));
  if (!p) throw new Error(`pool not found: ${prefix}`);
  return p;
};
/** Build a timestamp for a Hong Kong wall-clock time. */
const hkt = (y: number, m: number, d: number, hh: number, mm = 0): number => Date.UTC(y, m - 1, d, hh - 8, mm);

describe("time parsing", () => {
  it("parses Chinese session ranges", () => {
    expect(parseRangeTc("上午6時30分至中午12時")).toEqual({ start: 390, end: 720 });
    expect(parseRangeTc("下午1時至5時")).toEqual({ start: 780, end: 1020 });
    expect(parseRangeTc("晚上7時至9時30分")).toEqual({ start: 1140, end: 1290 });
    expect(parseRangeTc("上午7時至晚上10時")).toEqual({ start: 420, end: 1320 });
    expect(parseRangeTc("下午1時至6時")).toEqual({ start: 780, end: 1080 });
    expect(parseRangeTc("上午 8 時 30 分至中午 12 時")).toEqual({ start: 510, end: 720 });
  });

  it("handles session text with breaks and maintenance notes", () => {
    const raw = "第一節：上午6時30分至中午12時\n第二節：下午1時至5時\n第三節：晚上6時至10時\n（暫停開放時間：中午12時至下午1時及下午5時至6時）\n只開放室內泳池\n(戶外泳池維修：1.11.2026 - 15.4.2027)";
    const cell = parseCellTc(raw);
    expect(cell.closed).toBe(false);
    expect(cell.sessions).toEqual([
      { start: 390, end: 720 },
      { start: 780, end: 1020 },
      { start: 1080, end: 1320 },
    ]);
  });

  it("marks maintenance cells as closed and skips suspended sessions", () => {
    expect(parseCellTc("維修\n1.11.2026 - 31.3.2027")).toEqual({ closed: true, sessions: [] });
    expect(parseCellTc("維修\n(1.12.2026 - 20.1.2027)").closed).toBe(true);
    const mu = parseCellTc("星期一、二、三和日\n第一節：上午 8 時 30 分至中午 12 時\n第二節：下午 1 時至 6 時\n第三節：暫停開放\n星期四及六\n第一節：上午 8 時 30 分至中午 12 時\n第三節：晚上 7 時至 10 時\n星期五\n第三節：晚上 7 時至 10 時");
    const fri = mu.weekdaySessions?.find((x) => x.wd === 5);
    expect(fri?.sessions).toEqual([{ start: 1140, end: 1320 }]);
    const sun = mu.weekdaySessions?.find((x) => x.wd === 0);
    expect(sun?.sessions).toEqual([
      { start: 510, end: 720 },
      { start: 780, end: 1080 },
    ]);
  });
});

describe("EPD beach RSS parsing", () => {
  const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>環境保護署泳灘資訊</title><pubDate>Fri, 18 Dec 2026 15:32:39</pubDate>
  <item><title>更生灣泳灘的水質被評為良好(一級)</title><link>https://cd.epic.epd.gov.hk/EPICDI/beach/gradingreport/CAS/?lang=zh</link><description>&lt;table&gt;&lt;/table&gt;</description><pubDate>Fri, 18 Dec 2026 15:32:39</pubDate></item>
  <item><title>清水灣第二灣泳灘的水質被評為一般(二級)</title><link>https://cd.epic.epd.gov.hk/EPICDI/beach/gradingreport/CW2/?lang=zh</link><description>x</description><pubDate>Fri, 18 Dec 2026 15:32:39</pubDate></item>
  </channel></rss>`;
  it("parses TC grades, codes and publication time", () => {
    const rss = parseBeachRss(xml);
    expect(rss.items).toHaveLength(2);
    const g = parseGradesTc(rss);
    expect(g[0]).toMatchObject({ nameTc: "更生灣泳灘", grade: 1, code: "CAS" });
    expect(g[1]).toMatchObject({ nameTc: "清水灣第二灣泳灘", grade: 2, code: "CW2" });
    expect(g[0].publishedAt).toBe("2026-12-18T07:32:39.000Z");
  });
  it("parses EN grades", () => {
    const rss = parseBeachRss(
      `<rss><channel><pubDate>Fri, 18 Dec 2026 15:32:39</pubDate><item><title>Casam Beach water quality was rated as Good(Grade 1)</title><link>https://cd.epic.epd.gov.hk/EPICDI/beach/gradingreport/CAS/?lang=en</link><pubDate>Fri, 18 Dec 2026 15:32:39</pubDate></item></channel></rss>`,
    );
    expect(parseGradesEn(rss)[0]).toMatchObject({ nameEn: "Casam Beach", grade: 1, code: "CAS" });
  });
});

describe("snapshot dataset", () => {
  it("contains every pool and beach with official counts", () => {
    expect(feed.counts.pools).toBe(46);
    expect(feed.counts.winterOpenPools).toBe(30);
    expect(feed.counts.heatedPools).toBe(30);
    expect(feed.counts.beaches).toBe(42);
    expect(feed.counts.gradedBeaches).toBe(6);
    expect(feed.counts.grade1Beaches).toBe(4);
    expect(feed.pools.every((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))).toBe(true);
    expect(feed.beaches.every((b) => Number.isFinite(b.lat) && Number.isFinite(b.lng))).toBe(true);
  });

  it("includes Tin Sau Road pool (missing from the 2022 GeoJSON) with official CSDI coordinates", () => {
    const t = pool("天秀路");
    expect(t.district).toBe("元朗");
    expect(t.lat).toBeCloseTo(22.4671, 3);
    expect(t.lng).toBeCloseTo(114.0027, 3);
    expect(t.heated).toBe(true);
    expect(t.heatedFacilitiesTc).toContain("訓練池");
  });

  it("keeps sessions and cleaning days from LCSD", () => {
    const vp = pool("維多利亞公園");
    expect(vp.cleaning.weekday).toBe(1);
    expect(vp.cleaning.altWeekday).toBe(5);
    expect(vp.heatedFacilitiesTc).toEqual(expect.arrayContaining(["主池", "多用途池"]));
    expect(vp.closures.length).toBeGreaterThan(0);
    expect(vp.plans.find((p) => p.months.includes(2))?.closed).toBe(true);

    const wk = pool("灣仔");
    expect(wk.cleaning.window).toEqual({ start: 600, end: 960 });
    expect(wk.plans.find((p) => p.months.includes(12))?.closed).toBe(true);

    const kt = pool("堅尼地城");
    expect(kt.plans[0].sessions).toEqual([
      { start: 390, end: 720 },
      { start: 780, end: 1020 },
      { start: 1080, end: 1320 },
    ]);
    expect(kt.plans[0].noteTc).toContain("只開放室內泳池");
  });

  it("assigns EPD grades to the six year-round beaches", () => {
    const graded = feed.beaches.filter((b) => b.grade !== null);
    expect(graded.map((b) => b.nameTc).sort()).toEqual(["清水灣第二灣泳灘", "深水灣泳灘", "麗都灣泳灘", "更生灣泳灘", "黃金泳灘", "銀線灣泳灘"].sort());
    expect(feed.beaches.find((b) => b.nameTc === "深水灣泳灘")?.grade).toBe(1);
    expect(feed.beaches.find((b) => b.nameTc === "大埔龍尾泳灘")?.grade).toBeNull();
    expect(feed.weather?.temperatureC).not.toBeNull();
  });
});

describe("pool status (Hong Kong time)", () => {
  it("recognises the cleaning window and third-session reopen", () => {
    const vp = pool("維多利亞公園"); // cleans every Monday, 10:00 – end of 2nd session (17:00)
    const monday = hkt(2026, 12, 21, 10, 30);
    const st = getPoolStatus(vp, monday);
    expect(st.cleaningToday).toBe(true);
    expect(st.state).toBe("cleaning");
    expect(st.cleaningWindow).toEqual({ start: 600, end: 1020 });
    expect(st.intervals).toEqual([
      { start: 390, end: 600 },
      { start: 1080, end: 1320 },
    ]);
    expect(getPoolStatus(vp, hkt(2026, 12, 21, 9, 0)).state).toBe("open"); // 06:30–10:00 still open
    expect(getPoolStatus(vp, hkt(2026, 12, 21, 17, 30)).state).toBe("closed");
    const evening = getPoolStatus(vp, hkt(2026, 12, 21, 18, 30));
    expect(evening.state).toBe("open");
    expect(evening.nextChange).toEqual({ at: 1320, to: "closed" });
  });

  it("moves the cleansing day when the regular day is a public holiday", () => {
    const kt = pool("九龍仔"); // cleans every Monday; Tuesday if Monday is a public holiday
    expect(kt.cleaning.weekday).toBe(1);
    expect(kt.cleaning.altWeekday).toBe(2);
    // 2027-04-05 is Ching Ming Festival (Monday) → cleansing moves to Tuesday 2027-04-06
    expect(effectiveCleaningWeekday(kt, 2027, 4, 5)).toBe(2);
    expect(getPoolStatus(kt, hkt(2027, 4, 5, 10, 30)).state).toBe("open");
    expect(getPoolStatus(kt, hkt(2027, 4, 6, 10, 30)).state).toBe("cleaning");

    // Christmas 2026: Friday 25 Dec is a holiday → Sham Shui Po Park (Fri cleanser) cleans on Tuesday 22 Dec
    const ssp = pool("深水埗公園");
    expect(ssp.cleaning.weekday).toBe(5);
    expect(ssp.cleaning.altWeekday).toBe(2);
    expect(effectiveCleaningWeekday(ssp, 2026, 12, 25)).toBe(2);
  });

  it("treats December as maintenance for Wan Chai and schedules the reopened date", () => {
    const wk = pool("灣仔");
    const st = getPoolStatus(wk, hkt(2026, 12, 22, 15, 49));
    expect(st.state).toBe("maintenance");
    expect(st.nextOpening).toEqual({ dayOffset: 41, start: 420 }); // 1 Feb 2027 07:00 (Dec + Jan closed)
  });

  it("handles the single-session Wan Chai timetable on a normal day in November", () => {
    const wk = pool("灣仔");
    expect(getPoolStatus(wk, hkt(2026, 11, 18, 15, 0)).state).toBe("open");
    // Friday 2026-11-20 is the cleansing day: window 10:00–16:00
    const fri = hkt(2026, 11, 20, 12, 0);
    const st = getPoolStatus(wk, fri);
    expect(st.cleaningToday).toBe(true);
    expect(st.state).toBe("cleaning");
    expect(st.cleaningWindow).toEqual({ start: 600, end: 960 });
    expect(getPoolStatus(wk, hkt(2026, 11, 20, 16, 30)).state).toBe("open");
  });

  it("keeps winter-maintenance pools closed and finds the next season opening", () => {
    const pyk = pool("包玉剛");
    const now = hkt(2026, 12, 22, 15, 49);
    const st = getPoolStatus(pyk, now);
    expect(st.state).toBe("maintenance");
    const next = findNextOpening(pyk, now);
    expect(next).toEqual({ dayOffset: 100, start: 390 }); // 1 April 2027 06:30
    expect(openingLabel(next!, now, "zh-HK")).toBe("1/4 06:30");
    expect(openingLabel(next!, now, "en-US")).toBe("1/4 6:30 am");
  });

  it("closes every pool on the first three days of Lunar New Year", () => {
    const kt = pool("九龍仔"); // open through February
    expect(getPoolStatus(kt, hkt(2027, 2, 8, 10, 0)).state).toBe("lny");
    expect(getPoolStatus(kt, hkt(2027, 2, 10, 8, 0)).state).toBe("open");
  });

  it("marks Kwun Tong closed for its January–February annual overhaul", () => {
    const kt = pool("觀塘");
    expect(getPoolStatus(kt, hkt(2027, 1, 15, 9, 0)).state).toBe("maintenance");
    expect(getPoolStatus(kt, hkt(2026, 12, 22, 15, 49)).state).toBe("open");
  });

  it("computes today's open count at a known moment", () => {
    const now = hkt(2026, 12, 22, 15, 49);
    const open = feed.pools.filter((p) => getPoolStatus(p, now).state === "open").length;
    const cleaning = feed.pools.filter((p) => getPoolStatus(p, now).state === "cleaning").length;
    // 15:49 HKT: pools with a 13:00–17:00/18:00/18:30 session are open; cleaning-day pools (e.g. SSP, Tuen Mun NW) are still cleansing until 17:00–18:00.
    expect(open).toBeGreaterThan(15);
    expect(cleaning).toBeGreaterThanOrEqual(1);
    expect(open + cleaning).toBeLessThan(feed.pools.length);
  });

  it("exposes today's weekday-aware timetable for Mui Wo in April", () => {
    const mw = pool("梅窩");
    const fri = daySchedule(mw, 2027, 4, 2); // Friday: cleansing day, opens 3rd session only
    expect(fri.cleaningToday).toBe(true);
    expect(fri.sessions).toEqual([{ start: 1140, end: 1320 }]);
    const mon = daySchedule(mw, 2027, 4, 5);
    expect(mon.cleaningToday).toBe(false);
    expect(mon.sessions).toEqual([
      { start: 510, end: 720 },
      { start: 780, end: 1080 },
    ]);
  });
});

describe("formatting helpers", () => {
  it("formats clocks and countdowns without locale APIs", () => {
    expect(hhmm(390)).toBe("06:30");
    expect(hhmm(1320)).toBe("22:00");
    expect(clockEn(390)).toBe("6:30 am");
    expect(clockEn(720)).toBe("12:00 nn");
    expect(clockEn(1020)).toBe("5:00 pm");
    expect(formatCountdown(95, "zh-HK")).toBe("1 小時 35 分");
    expect(formatCountdown(95, "en-US")).toBe("1h 35m");
    expect(formatCountdown(42, "zh-HK")).toBe("42 分鐘");
  });

  it("splits Hong Kong wall-clock parts correctly", () => {
    const p = hkParts(hkt(2026, 12, 22, 15, 49));
    expect(p).toMatchObject({ y: 2026, m: 12, d: 22, wd: 2, mins: 15 * 60 + 49 });
  });
});
