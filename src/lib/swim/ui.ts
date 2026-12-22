import { dict, pickLang } from "./i18n";
import { formatCountdown, hhmm, hkParts, openingLabel } from "./schedule";
import type { Beach, Lang, Pool, PoolState, PoolStatus, Session } from "./types";

export type Tone = { badge: string; dot: string; ring: string };

export const STATE_TONES: Record<PoolState, Tone> = {
  open: {
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
    dot: "bg-emerald-500",
    ring: "ring-emerald-400/40",
  },
  cleaning: {
    badge: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
    dot: "bg-amber-500",
    ring: "ring-amber-400/40",
  },
  maintenance: {
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300",
    dot: "bg-rose-500",
    ring: "ring-rose-400/40",
  },
  closed: {
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
    dot: "bg-slate-400",
    ring: "ring-slate-400/30",
  },
  lny: {
    badge: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-300",
    dot: "bg-violet-500",
    ring: "ring-violet-400/40",
  },
  offseason: {
    badge: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
    dot: "bg-sky-500",
    ring: "ring-sky-400/40",
  },
};

export function stateLabel(state: PoolState, lang: Lang): string {
  const t = dict(lang);
  switch (state) {
    case "open":
      return t.openNow;
    case "cleaning":
      return t.cleaning;
    case "maintenance":
      return t.maintenance;
    case "lny":
      return t.lny;
    case "offseason":
      return t.offseason;
    default:
      return t.closed;
  }
}

export function currentSession(status: PoolStatus, nowMs: number): { session: Session; index: number } | null {
  const mins = hkParts(nowMs).mins;
  for (let i = 0; i < status.todaySessions.length; i++) {
    const s = status.todaySessions[i];
    if (mins >= s.start && mins < s.end) return { session: s, index: i };
  }
  return null;
}

/** One-line live status text for a pool, e.g. "第 1 節開放中 · 至 12:00 · 仲有 1 小時 20 分". */
export function poolStatusLine(_pool: Pool, status: PoolStatus, nowMs: number, lang: Lang): string {
  const t = dict(lang);
  const mins = hkParts(nowMs).mins;
  const clock = (m: number) => hhmm(m);
  const fmtSess = (i: number) =>
    lang === "en-US" ? `Session ${i + 1}` : `第 ${i + 1} 節`;

  if (status.state === "open") {
    const cur = currentSession(status, nowMs);
    if (!cur) return t.openNow;
    const until = clock(cur.session.end);
    let line = `${fmtSess(cur.index)} · ${t.sessionUntil} ${until}`;
    if (status.nextChange && status.nextChange.to === "cleaning") {
      line += ` · ${t.cleaningDayToday}`;
    } else if (status.nextChange) {
      line += ` · ${t.countdown} ${formatCountdown(status.nextChange.at - mins, lang)}`;
    }
    return line;
  }
  if (status.state === "cleaning" && status.cleaningWindow) {
    const end = status.cleaningWindow.end;
    let line = `${t.cleanUntil} ${clock(end)}`;
    if (status.nextChange?.to === "open") line += ` · ${t.reopen} ${clock(end)}`;
    else if (status.nextOpening && status.nextOpening.dayOffset === 0) line += ` · ${t.nextSession} ${clock(status.nextOpening.start)}`;
    return line;
  }
  if (status.nextOpening) {
    if (status.state === "maintenance") return `${t.maintenance} · ${openingLabel(status.nextOpening, nowMs, lang)} ${t.reopen}`;
    if (status.state === "lny") return `${t.lny} · ${openingLabel(status.nextOpening, nowMs, lang)} ${t.reopen}`;
    if (status.state === "offseason") return openingLabel(status.nextOpening, nowMs, lang);
    return `${t.nextSession} ${openingLabel(status.nextOpening, nowMs, lang)}`;
  }
  return stateLabel(status.state, lang);
}

export function gradeText(grade: 1 | 2 | 3 | 4, lang: Lang): string {
  const map = {
    1: { tc: "良好（一級）", en: "Good · Grade 1" },
    2: { tc: "一般（二級）", en: "Fair · Grade 2" },
    3: { tc: "欠佳（三級）", en: "Poor · Grade 3" },
    4: { tc: "極差（四級）", en: "Very poor · Grade 4" },
  } as const;
  return map[grade][lang === "en-US" ? "en" : "tc"];
}

export function gradeTone(grade: 1 | 2 | 3 | 4): string {
  switch (grade) {
    case 1:
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300";
    case 2:
      return "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200";
    case 3:
      return "bg-orange-100 text-orange-900 dark:bg-orange-500/20 dark:text-orange-200";
    default:
      return "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300";
  }
}

export function gradeDotColor(grade: 1 | 2 | 3 | 4 | null): string {
  switch (grade) {
    case 1:
      return "#0e9f6e";
    case 2:
      return "#d97706";
    case 3:
      return "#ea580c";
    case 4:
      return "#dc2626";
    default:
      return "#3f8f8c";
  }
}

export function shortDateDm(iso: string | null): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "—";
  const { m, d } = hkParts(ms);
  return `${d}/${m}`;
}

export function poolShortDate(iso: string | null, lang: Lang): string {
  if (!iso) return "—";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "—";
  const { y, m, d } = hkParts(ms);
  return lang === "en-US" ? `${d}/${m}/${y}` : `${d}/${m}/${y}`;
}

/** True when a cleansing notice mentions a date that is still in the future (or within the last week). */
export function noticeIsCurrent(notice: string, nowMs: number): boolean {
  if (!notice) return true;
  const m = notice.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (!m) return true;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), -8, 0, 0);
  return t + 7 * 24 * 3600 * 1000 >= nowMs;
}

/** Google Maps directions link (works on mobile & desktop). */
export function mapsUrl(lat: number, lng: number, mode: "walking" | "transit"): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode}`;
}

export function itemName(item: Pool | Beach, lang: Lang): string {
  return pickLang(lang, item.nameTc, item.nameEn);
}
