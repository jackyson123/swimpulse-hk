export type Lang = "zh-HK" | "en-US";

/** Minutes from midnight, Hong Kong time (UTC+8). */
export type Session = { start: number; end: number };

export type PoolMonthPlan = {
  /** Calendar month numbers (1–12) this timetable cell covers. */
  months: number[];
  /** Whole-pool maintenance / no public sessions in this part of the timetable. */
  closed: boolean;
  sessions: Session[];
  /** Some cells (e.g. Mui Wo) give a different timetable per weekday. */
  weekdaySessions?: { wd: number; sessions: Session[] }[];
  noteTc: string;
  noteEn: string;
};

export type PoolCleaning = {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number | null;
  /** Replacement weekday when the regular cleaning day is a public holiday. */
  altWeekday: number | null;
  /** Optional explicit cleaning window parsed from the bracket (e.g. Wan Chai 10:00–16:00). */
  window: Session | null;
  noteTc: string;
  noteEn: string;
  noticeTc: string;
  noticeEn: string;
};

export type PoolClosure = {
  timeTc: string;
  timeEn: string;
  facilityTc: string;
  facilityEn: string;
  reasonTc: string;
  reasonEn: string;
  remarkTc: string;
  remarkEn: string;
};

export type Pool = {
  id: string;
  kind: "pool";
  nameTc: string;
  nameEn: string;
  district: string;
  districtEn: string;
  addressTc: string;
  addressEn: string;
  phone: string;
  lat: number;
  lng: number;
  heated: boolean;
  heatedFacilitiesTc: string[];
  heatedFacilitiesEn: string[];
  facilitiesTc: string;
  facilitiesEn: string;
  /** True when any of the winter-season months (Nov–Mar) has public sessions. */
  winterOpen: boolean;
  /** Month numbers shown in the LCSD timetable header, e.g. [11,12,1,2,3,4,5]. */
  months: number[];
  plans: PoolMonthPlan[];
  annualMaintTc: string;
  annualMaintEn: string;
  cleaning: PoolCleaning;
  closures: PoolClosure[];
  photo: string | null;
  detailUrlTc: string;
  detailUrlEn: string;
};

export type Beach = {
  id: string;
  kind: "beach";
  nameTc: string;
  nameEn: string;
  district: string;
  districtEn: string;
  addressTc: string;
  addressEn: string;
  lat: number;
  lng: number;
  grade: 1 | 2 | 3 | 4 | null;
  /** ISO instant when EPD published the grading (RSS pubDate, UTC+8). */
  gradedAt: string | null;
  reportUrlTc: string | null;
  reportUrlEn: string | null;
  epdCode: string | null;
  detailUrlTc: string;
  detailUrlEn: string;
};

export type WeatherWarning = {
  code: string;
  nameTc: string;
  nameEn: string;
};

export type Weather = {
  updatedAt: string;
  temperatureC: number | null;
  tempPlaceTc: string;
  tempPlaceEn: string;
  uvIndex: number | null;
  uvDescTc: string;
  uvDescEn: string;
  humidity: number | null;
  warnings: WeatherWarning[];
};

export type SwimFeed = {
  generatedAt: string;
  /** LCSD pool detail page revision date text (e.g. "2026年12月22日"). */
  poolsRevisedTc: string;
  poolsRevisedEn: string;
  /** EPD beach grading publication time (RSS pubDate). */
  gradingPublishedAt: string | null;
  source: "live" | "snapshot" | "cached";
  pools: Pool[];
  beaches: Beach[];
  weather: Weather | null;
  counts: {
    pools: number;
    winterOpenPools: number;
    heatedPools: number;
    beaches: number;
    gradedBeaches: number;
    grade1Beaches: number;
  };
};

export type PoolState = "open" | "cleaning" | "maintenance" | "closed" | "lny" | "offseason";

export type NextOpening = {
  dayOffset: number;
  /** Minutes from midnight HKT on that day. */
  start: number;
};

export type PoolStatus = {
  state: PoolState;
  todayPlan: PoolMonthPlan | null;
  /** Today's actually-open intervals after maintenance / cleaning rules. */
  intervals: Session[];
  /** Today's base sessions (before cleaning splits), useful for displaying the day's timetable. */
  todaySessions: Session[];
  /** Upcoming state-change minute today (end of open session, start/end of cleaning). */
  nextChange: { at: number; to: "cleaning" | "closed" | "open" } | null;
  cleaningToday: boolean;
  cleaningWindow: Session | null;
  nextOpening: NextOpening | null;
};
