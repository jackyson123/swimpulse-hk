export const SOURCES = {
  poolsDetailTc: "https://www.lcsd.gov.hk/clpss/tc/webApp/Swimming.do",
  poolsDetailEn: "https://www.lcsd.gov.hk/clpss/en/webApp/Swimming.do",
  poolsGeo: "https://www.lcsd.gov.hk/datagovhk/facility/facility-swimming-pools.json",
  beachesGeo: "https://www.lcsd.gov.hk/datagovhk/facility/facility-beaches.json",
  beachRssTc: "https://cd.epic.epd.gov.hk/beachpsi/tc/beach2.rss",
  beachRssEn: "https://cd.epic.epd.gov.hk/beachpsi/en/beach2.rss",
  hkoRhrTc: "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc",
  hkoRhrEn: "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=en",
  hkoWarnTc: "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=tc",
  hkoWarnEn: "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=en",
} as const;

export const SITE_URL = "https://swimpulse-hk.vercel.app";

/** Canonical 18 district keys (Chinese, LCSD GeoJSON SEARCH01_TC values normalised). */
export const DISTRICTS: { key: string; en: string }[] = [
  { key: "中西區", en: "Central & Western" },
  { key: "灣仔", en: "Wan Chai" },
  { key: "東區", en: "Eastern" },
  { key: "南區", en: "Southern" },
  { key: "油尖旺", en: "Yau Tsim Mong" },
  { key: "深水埗", en: "Sham Shui Po" },
  { key: "九龍城", en: "Kowloon City" },
  { key: "黃大仙", en: "Wong Tai Sin" },
  { key: "觀塘", en: "Kwun Tong" },
  { key: "葵青", en: "Kwai Tsing" },
  { key: "荃灣", en: "Tsuen Wan" },
  { key: "屯門", en: "Tuen Mun" },
  { key: "元朗", en: "Yuen Long" },
  { key: "北區", en: "North" },
  { key: "大埔", en: "Tai Po" },
  { key: "沙田", en: "Sha Tin" },
  { key: "西貢", en: "Sai Kung" },
  { key: "離島", en: "Islands" },
];

export const DISTRICT_EN: Record<string, string> = Object.fromEntries(DISTRICTS.map((d) => [d.key, d.en]));

/** Normalise LCSD district spellings (e.g. "灣仔區" → "灣仔", "元朗區" → "元朗"). */
export function normalizeDistrict(raw: string): string {
  const trimmed = raw.trim();
  const direct = DISTRICTS.find((d) => d.key === trimmed);
  if (direct) return direct.key;
  const stripped = trimmed.replace(/區$/, "");
  const found = DISTRICTS.find((d) => d.key === stripped || d.en.toLowerCase() === stripped.toLowerCase());
  return found ? found.key : stripped;
}

/**
 * Hong Kong general holidays (gov.hk 2026 & 2027 lists). Used only to reschedule
 * the LCSD weekly cleansing day when it falls on a public holiday.
 */
export const PUBLIC_HOLIDAYS = new Set<string>([
  // 2026
  "2026-01-01",
  "2026-02-17",
  "2026-02-18",
  "2026-02-19",
  "2026-04-03",
  "2026-04-04",
  "2026-04-06",
  "2026-04-07",
  "2026-05-01",
  "2026-05-25",
  "2026-06-19",
  "2026-07-01",
  "2026-09-26",
  "2026-10-01",
  "2026-10-19",
  "2026-12-25",
  "2026-12-26",
  // 2027
  "2027-01-01",
  "2027-02-06",
  "2027-02-08",
  "2027-02-09",
  "2027-03-26",
  "2027-03-27",
  "2027-03-29",
  "2027-04-05",
  "2027-05-01",
  "2027-05-13",
  "2027-06-09",
  "2027-07-01",
  "2027-09-16",
  "2027-10-01",
  "2027-10-08",
  "2027-12-25",
  "2027-12-27",
  // 2028
  "2028-01-01",
  "2028-01-26",
  "2028-01-27",
  "2028-01-28",
  "2028-04-14",
  "2028-04-15",
  "2028-04-17",
  "2028-04-18",
  "2028-05-01",
  "2028-05-26",
  "2028-06-26",
  "2028-07-01",
  "2028-10-02",
  "2028-10-05",
  "2028-12-25",
  "2028-12-26",
]);

/** Lunar New Year first three days: every LCSD public pool is closed (LCSD Note 4). */
export const LNY_CLOSURE_DAYS = new Set<string>(["2026-02-17", "2026-02-18", "2026-02-19", "2027-02-06", "2027-02-07", "2027-02-08", "2028-01-26", "2028-01-27", "2028-01-28"]);

export const GRADE_META: Record<
  1 | 2 | 3 | 4,
  { tc: string; en: string; shortTc: string; shortEn: string; color: string; darkColor: string }
> = {
  1: { tc: "良好", en: "Good", shortTc: "一級", shortEn: "Grade 1", color: "#0e9f6e", darkColor: "#34d399" },
  2: { tc: "一般", en: "Fair", shortTc: "二級", shortEn: "Grade 2", color: "#d97706", darkColor: "#fbbf24" },
  3: { tc: "欠佳", en: "Poor", shortTc: "三級", shortEn: "Grade 3", color: "#ea580c", darkColor: "#fb923c" },
  4: { tc: "極差", en: "Very Poor", shortTc: "四級", shortEn: "Grade 4", color: "#dc2626", darkColor: "#f87171" },
};

export const WEEKDAY_TC = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
export const WEEKDAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const EPD_ADVISORY_TC =
  "雖然泳灘等級反映一般情況下的水質，但大雨期間及過後水質或會暫時受影響，泳客應避免在風暴或大雨後三天內游泳。（環保署提醒）";
export const EPD_ADVISORY_EN =
  "Beach grades reflect normal water quality; during and after heavy rain water quality may be temporarily affected. Swimmers should avoid swimming for three days after storms or heavy rain. (EPD advice)";
