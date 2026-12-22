import { LNY_CLOSURE_DAYS, PUBLIC_HOLIDAYS } from "./constants";
import type { NextOpening, Pool, PoolMonthPlan, PoolStatus, PoolState, Session } from "./types";

export const HK_OFFSET_MS = 8 * 60 * 60 * 1000;

export type HkParts = {
  y: number;
  m: number;
  d: number;
  /** 0 = Sunday … 6 = Saturday */
  wd: number;
  /** Minutes from midnight HKT. */
  mins: number;
};

export function hkParts(ms: number): HkParts {
  const d = new Date(ms + HK_OFFSET_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    wd: d.getUTCDay(),
    mins: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function dateKey(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Calendar arithmetic done in UTC so it never depends on the host timezone. */
export function shiftDate(y: number, m: number, d: number, deltaDays: number): { y: number; m: number; d: number; wd: number } {
  const t = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
}

export function isPublicHoliday(y: number, m: number, d: number): boolean {
  return PUBLIC_HOLIDAYS.has(dateKey(y, m, d));
}

export function isLnyClosure(y: number, m: number, d: number): boolean {
  return LNY_CLOSURE_DAYS.has(dateKey(y, m, d));
}

/** Monday = 0 … Sunday = 6 */
export function mondayOffset(wd: number): number {
  return (wd + 6) % 7;
}

export function planForMonth(pool: Pool, month: number): PoolMonthPlan | null {
  return pool.plans.find((p) => p.months.includes(month)) ?? null;
}

/**
 * Effective weekly cleansing weekday for the week containing (y, m, d).
 * LCSD: if the regular cleansing day is a public holiday the pool opens as usual
 * and cleansing moves to the weekday shown in brackets (same week).
 */
export function effectiveCleaningWeekday(pool: Pool, y: number, m: number, d: number): number | null {
  const regular = pool.cleaning.weekday;
  if (regular === null) return null;
  const wd = shiftDate(y, m, d, 0).wd;
  const monday = shiftDate(y, m, d, -mondayOffset(wd));
  const regularDate = shiftDate(monday.y, monday.m, monday.d, mondayOffset(regular));
  if (isPublicHoliday(regularDate.y, regularDate.m, regularDate.d)) {
    return pool.cleaning.altWeekday;
  }
  return regular;
}

export type DaySchedule = {
  intervals: Session[];
  /** Today's base sessions before the cleansing window is applied. */
  sessions: Session[];
  cleaningToday: boolean;
  cleaningWindow: Session | null;
  plan: PoolMonthPlan | null;
  closedReason: "maintenance" | "lny" | "offseason" | null;
};

/** Open intervals for one calendar day in Hong Kong, after maintenance, LNY and cleansing rules. */
export function daySchedule(pool: Pool, y: number, m: number, d: number): DaySchedule {
  const plan = planForMonth(pool, m);
  if (!plan) return { intervals: [], sessions: [], cleaningToday: false, cleaningWindow: null, plan: null, closedReason: "offseason" };
  if (isLnyClosure(y, m, d)) {
    return { intervals: [], sessions: [], cleaningToday: false, cleaningWindow: null, plan, closedReason: "lny" };
  }
  const wd = shiftDate(y, m, d, 0).wd;
  const weekdayOverride = plan.weekdaySessions?.find((x) => x.wd === wd);
  const baseSessions = plan.weekdaySessions && plan.weekdaySessions.length > 0 ? (weekdayOverride ? weekdayOverride.sessions : []) : plan.sessions;
  if (plan.closed || baseSessions.length === 0) {
    return { intervals: [], sessions: baseSessions, cleaningToday: false, cleaningWindow: null, plan, closedReason: "maintenance" };
  }
  const eff = effectiveCleaningWeekday(pool, y, m, d);
  const cleaningToday = eff !== null && eff === wd;
  if (!cleaningToday) {
    return { intervals: baseSessions, sessions: baseSessions, cleaningToday: false, cleaningWindow: null, plan, closedReason: null };
  }
  // Cleansing window: 10:00 to the end of the 2nd session, or the bracketed time for single-session pools.
  const cleanStart = pool.cleaning.window ? pool.cleaning.window.start : 10 * 60;
  let cleanEnd = pool.cleaning.window
    ? pool.cleaning.window.end
    : baseSessions[Math.min(1, baseSessions.length - 1)].end;
  // A day whose only session is the 3rd session (e.g. Mui Wo on Fridays) reopens at that session.
  if (baseSessions.length === 1 && baseSessions[0].start >= 1140) {
    cleanEnd = Math.min(cleanEnd, baseSessions[0].start);
  }
  const window = { start: cleanStart, end: cleanEnd };
  const intervals: Session[] = [];
  for (const s of baseSessions) {
    if (s.end <= cleanStart || s.start >= cleanEnd) {
      intervals.push(s);
      continue;
    }
    if (s.start < cleanStart) intervals.push({ start: s.start, end: cleanStart });
    if (s.end > cleanEnd) intervals.push({ start: cleanEnd, end: s.end });
  }
  return { intervals, sessions: baseSessions, cleaningToday: true, cleaningWindow: window, plan, closedReason: null };
}

/** Scan forward (up to 240 days) for the next moment a pool opens. */
export function findNextOpening(pool: Pool, nowMs: number): NextOpening | null {
  const { y, m, d, mins } = hkParts(nowMs);
  for (let off = 0; off <= 240; off++) {
    const dd = shiftDate(y, m, d, off);
    const { intervals } = daySchedule(pool, dd.y, dd.m, dd.d);
    for (const iv of intervals) {
      if (off === 0 && iv.start <= mins) continue;
      return { dayOffset: off, start: iv.start };
    }
  }
  return null;
}

export function getPoolStatus(pool: Pool, nowMs: number): PoolStatus {
  const { y, m, d, mins } = hkParts(nowMs);
  const day = daySchedule(pool, y, m, d);
  const todayPlan = day.plan;
  const intervals = day.intervals;
  const cleaningWindow = day.cleaningWindow;
  const cleaningToday = day.cleaningToday;
  const nextOpening = findNextOpening(pool, nowMs);

  if (!todayPlan) {
    return { state: "offseason", todayPlan: null, intervals: [], todaySessions: [], nextChange: null, cleaningToday: false, cleaningWindow: null, nextOpening };
  }
  if (day.closedReason === "lny") {
    return { state: "lny", todayPlan, intervals: [], todaySessions: [], nextChange: null, cleaningToday: false, cleaningWindow: null, nextOpening };
  }
  if (day.closedReason === "maintenance") {
    return { state: "maintenance", todayPlan, intervals: [], todaySessions: [], nextChange: null, cleaningToday: false, cleaningWindow: null, nextOpening };
  }

  let state: PoolState = "closed";
  let nextChange: PoolStatus["nextChange"] = null;

  const inCleaning = cleaningToday && cleaningWindow !== null && mins >= cleaningWindow.start && mins < cleaningWindow.end;
  if (inCleaning && cleaningWindow) {
    state = "cleaning";
    const reopen = intervals.find((iv) => iv.start === cleaningWindow.end);
    nextChange = { at: cleaningWindow.end, to: reopen ? "open" : "closed" };
  } else {
    const cur = intervals.find((iv) => mins >= iv.start && mins < iv.end);
    if (cur) {
      state = "open";
      if (cleaningToday && cleaningWindow && cur.start < cleaningWindow.start && cur.end > cleaningWindow.start) {
        nextChange = { at: cleaningWindow.start, to: "cleaning" };
      } else {
        nextChange = { at: cur.end, to: "closed" };
      }
    }
  }

  return { state, todayPlan, intervals, todaySessions: day.sessions, nextChange, cleaningToday, cleaningWindow, nextOpening };
}

// ---------- formatting (no Intl / toLocaleString → identical on SSR & client) ----------

export function hhmm(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

/** 12-hour clock label for English mode, e.g. "6:30 am", "12:00 nn". */
export function clockEn(mins: number): string {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const suffix = h24 < 12 ? "am" : h24 < 18 ? "pm" : "pm";
  let h = h24 % 12;
  if (h === 0) h = 12;
  if (h24 === 12) return `12:${pad2(m)} nn`;
  return `${h}:${pad2(m)} ${suffix}`;
}

export function formatCountdown(totalMinutes: number, lang: "zh-HK" | "en-US"): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (lang === "en-US") {
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }
  if (h > 0) return `${h} 小時 ${m} 分`;
  return `${m} 分鐘`;
}

/** "今日 13:00" / "明日 06:30" / "24/12 06:30" — deterministic, no locale APIs. */
export function openingLabel(next: NextOpening, nowMs: number, lang: "zh-HK" | "en-US"): string {
  const { y, m, d } = hkParts(nowMs);
  const when = shiftDate(y, m, d, next.dayOffset);
  const time = lang === "en-US" ? clockEn(next.start) : hhmm(next.start);
  if (next.dayOffset === 0) return lang === "en-US" ? `today ${time}` : `今日 ${time}`;
  if (next.dayOffset === 1) return lang === "en-US" ? `tomorrow ${time}` : `明日 ${time}`;
  const date = `${when.d}/${when.m}`;
  return lang === "en-US" ? `${date} ${time}` : `${when.d}/${when.m} ${time}`;
}

export function formatDateTimeHk(iso: string | null, lang: "zh-HK" | "en-US"): string {
  if (!iso) return "—";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "—";
  const { y, m, d, mins } = hkParts(t);
  const time = hhmm(mins);
  if (lang === "en-US") return `${d}/${m}/${y} ${time}`;
  return `${y}年${m}月${d}日 ${time}`;
}
