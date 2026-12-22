import { DISTRICT_EN, DISTRICTS, normalizeDistrict, WEEKDAY_TC } from "./constants";
import type { Beach, Pool, PoolCleaning, PoolClosure, PoolMonthPlan, Session, Weather, WeatherWarning } from "./types";

// ---------------------------------------------------------------------------
// Small text / HTML helpers (no DOM, no dependencies — runs in Node & browser)
// ---------------------------------------------------------------------------

export function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&lsquo;/gi, "‘")
    .replace(/&rsquo;/gi, "’")
    .replace(/&ldquo;/gi, "“")
    .replace(/&rdquo;/gi, "”")
    .replace(/&hellip;/gi, "…")
    .replace(/&middot;/gi, "·")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)));
}

export function htmlToText(html: string): string {
  let s = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|td|th|h\d|li|table)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  s = decodeEntities(s).replace(/\u00a0/g, " ");
  s = s.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
  return s.trim();
}

/** Collapse spaces that HTML formatting inserted between CJK characters. */
export function tidyCjk(s: string): string {
  return s
    .replace(/(?<=[\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff])/g, "")
    .replace(/(?<=[\u4e00-\u9fff])\s+(?=[，。、；：（）「」])/g, "")
    .replace(/(?<=[，。、；：（）「」])\s+(?=[\u4e00-\u9fff])/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();
}

function tidyEn(s: string): string {
  return s
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;:)])/g, "$1")
    .replace(/\n\s+/g, "\n")
    .trim();
}

function stripParentheticals(s: string): string {
  return s.replace(/[（(][^（）()]*[）)]/g, " ");
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---------------------------------------------------------------------------
// Time & session parsing (Hong Kong timetable text)
// ---------------------------------------------------------------------------

const DAYPART = "(?:上午|下午|中午|晚上|凌晨|早上|清晨)";
const TIME_TOKEN = `${DAYPART}?\\s*\\d{1,2}\\s*[時时](?:\\s*(?:半|\\d{1,2}\\s*分))?`;
const RANGE_TC = new RegExp(`(${TIME_TOKEN}\\s*至\\s*${TIME_TOKEN})`);
const TIME_EXPR_TC = new RegExp(`(${DAYPART})?\\s*(\\d{1,2})\\s*[時时]\\s*(?:(半)|(\\d{1,2})\\s*分)?`, "g");

function toMinutes(daypart: string | undefined, hourStr: string, half: boolean, minsStr: string | undefined, inherit?: string): number {
  let hour = Number(hourStr);
  const m = half ? 30 : minsStr ? Number(minsStr) : 0;
  const dp = daypart ?? inherit;
  if ((dp === "下午" || dp === "晚上") && hour < 12) hour += 12;
  if (dp === "中午" && hour < 12) hour += 12;
  if ((dp === "上午" || dp === "凌晨") && hour === 12) hour = 0;
  return hour * 60 + m;
}

type TimeMatch = { daypart?: string; hour: string; half?: string; mins?: string };

function findTimeMatches(text: string): TimeMatch[] {
  const out: TimeMatch[] = [];
  TIME_EXPR_TC.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TIME_EXPR_TC.exec(text)) !== null) {
    out.push({ daypart: m[1], hour: m[2], half: m[3], mins: m[4] });
  }
  return out;
}

/** Parse "上午6時30分至中午12時" / "下午1時至5時" / "晚上7時至9時30分" into minutes. */
export function parseRangeTc(rangeText: string): Session | null {
  const idx = rangeText.indexOf("至");
  if (idx < 0) return null;
  const left = rangeText.slice(0, idx);
  const right = rangeText.slice(idx + 1);
  const a = findTimeMatches(left);
  const b = findTimeMatches(right);
  if (a.length === 0 || b.length === 0) return null;
  const startM = a[a.length - 1];
  const endM = b[0];
  const start = toMinutes(startM.daypart, startM.hour, Boolean(startM.half), startM.mins);
  const end = toMinutes(endM.daypart, endM.hour, Boolean(endM.half), endM.mins, startM.daypart);
  if (!(end > start)) return null;
  return { start, end };
}

export type ParsedCell = { closed: boolean; sessions: Session[]; weekdaySessions?: { wd: number; sessions: Session[] }[] };

const WEEKDAY_CHAR: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };

/** Expand "星期一、二、三和日" → [1,2,3,0]; "星期四及六" → [4,6]. */
function weekdaysInHeader(line: string): number[] {
  const out: number[] = [];
  const m = line.match(/星期([一二三四五六日天])(.*)$/);
  if (!m) return out;
  out.push(WEEKDAY_CHAR[m[1]]);
  const re = /([一二三四五六日天])/g;
  let mm: RegExpExecArray | null;
  while ((mm = re.exec(m[2])) !== null) out.push(WEEKDAY_CHAR[mm[1]]);
  return Array.from(new Set(out));
}

function parseSessionsFromText(text: string): Session[] {
  const sessions: Session[] = [];
  const parts = text.split(/第[一二三]節\s*[:：]?/);
  if (parts.length > 1) {
    for (const seg of parts.slice(1)) {
      const cleaned = stripParentheticals(seg);
      const m = cleaned.match(RANGE_TC);
      if (!m) continue;
      const range = parseRangeTc(m[1]);
      if (range) sessions.push(range);
    }
  } else {
    const cleaned = stripParentheticals(text);
    const m = cleaned.match(RANGE_TC);
    if (m) {
      const range = parseRangeTc(m[1]);
      if (range) sessions.push(range);
    }
  }
  return sessions;
}

/** Parse one timetable cell (TC) into sessions. A cell without sessions and mentioning 維修 is maintenance. */
export function parseCellTc(raw: string): ParsedCell {
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const weekdayHeaders = lines.filter((l) => /^星期[一二三四五六日天]/.test(l) && !/第[一二三]節/.test(l));
  if (weekdayHeaders.length >= 2) {
    // Weekday-specific blocks (e.g. Mui Wo in summer months).
    const blocks: { wds: number[]; text: string }[] = [];
    let current: { wds: number[]; text: string } | null = null;
    for (const line of lines) {
      if (/^星期[一二三四五六日天]/.test(line) && !/第[一二三]節/.test(line)) {
        current = { wds: weekdaysInHeader(line), text: "" };
        blocks.push(current);
      } else if (current) {
        current.text += `${line}\n`;
      }
    }
    const weekdaySessions: { wd: number; sessions: Session[] }[] = [];
    for (const b of blocks) {
      const s = parseSessionsFromText(b.text);
      for (const wd of b.wds) weekdaySessions.push({ wd, sessions: s });
    }
    const union = blocks.flatMap((b) => parseSessionsFromText(b.text));
    return { closed: false, sessions: union, weekdaySessions };
  }
  const sessions = parseSessionsFromText(raw);
  const closed = sessions.length === 0 && /維修/.test(raw);
  return { closed, sessions };
}

function joinNoteLines(text: string, lang: "tc" | "en"): string {
  const tidy = lang === "tc" ? tidyCjk : tidyEn;
  const lines = text
    .split("\n")
    .map((l) => tidy(l.trim()))
    .filter((l) => Boolean(l) && !/^星期[一二三四五六日天]/.test(l));
  const out: string[] = [];
  for (const line of lines) {
    if (out.length === 0) {
      out.push(line);
      continue;
    }
    const prev = out[out.length - 1];
    if (/[：:]$/.test(prev)) {
      out[out.length - 1] = `${prev}${lang === "en" && /^[（(]/.test(line) ? " " : ""}${line}`;
    } else if (/^[（(]/.test(line)) {
      out[out.length - 1] = `${prev}${lang === "en" ? " " : ""}${line}`;
    } else {
      out.push(line);
    }
  }
  return out.join(lang === "tc" ? "；" : "; ");
}

function cellNoteTc(raw: string): string {
  const parts = raw.split(/第[一二三]節\s*[:：]?/);
  let t: string;
  if (parts.length > 1) {
    t = parts
      .slice(1)
      .map((seg) => seg.replace(RANGE_TC, " "))
      .join("\n");
  } else {
    t = raw.replace(RANGE_TC, " ");
  }
  // Drop the session-break note; keep facility-maintenance notes such as （戶外泳池維修：1.11.2026 - 15.4.2027）.
  t = t.replace(/[（(][^（）()]*(?:暫停開放時間|休池)[^（）()]*[）)]/g, " ");
  t = t.replace(/暫停開放/g, " ");
  return joinNoteLines(t, "tc");
}

const RANGE_EN =
  /\b\d{1,2}:\d{2}(?:\s*(?:am|pm|nn))?\s*[-–]\s*\d{1,2}:\d{2}(?:\s*(?:am|pm|nn))?|\b\d{1,2}\s*(?:am|pm|nn)\s*[-–]\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|nn)?/gi;

function cellNoteEn(raw: string): string {
  let t = raw;
  const parts = t.split(/\d(?:st|nd|rd)\s+Session\s*[:：]?/i);
  if (parts.length > 1) {
    t = parts.slice(1).join("\n");
  }
  t = t.replace(/[（(]\s*Session breaks[^）)]*[）)]/gi, " ");
  t = t.replace(RANGE_EN, " ");
  return joinNoteLines(t, "en");
}


// ---------------------------------------------------------------------------
// LCSD public swimming pools detail page (both languages, 46 panels each)
// ---------------------------------------------------------------------------

function splitPanels(html: string): string[] {
  return html.split(/<div class="panel panel-primary">/i).slice(1);
}

function panelName(panel: string): string {
  const m = panel.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
  return m ? htmlToText(m[1]) : "";
}

function fieldHtml(panel: string, label: string): string {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<b>${escaped}<\\/b>[\\s\\S]*?<\\/td>\\s*<td[^>]*>([\\s\\S]*?)<\\/td>`, "i");
  const m = panel.match(re);
  return m ? m[1] : "";
}

const MONTH_TC: Record<string, number> = {
  一月: 1, 二月: 2, 三月: 3, 四月: 4, 五月: 5, 六月: 6, 七月: 7, 八月: 8, 九月: 9, 十月: 10, 十一月: 11, 十二月: 12,
};
const MONTH_EN: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

type RawCell = { months: number[]; text: string };

function extractTableAfter(panel: string, marker: string): string | null {
  const i = panel.indexOf(marker);
  if (i < 0) return null;
  const j = panel.indexOf("<table", i);
  if (j < 0) return null;
  const k = panel.indexOf("</table>", j);
  if (k < 0) return null;
  return panel.slice(j, k + 8);
}

function parseRowCells(rowHtml: string): { attr: string; body: string; colspan: number }[] {
  const cells: { attr: string; body: string; colspan: number }[] = [];
  const re = /<t([hd])([^>]*)>([\s\S]*?)<\/t\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rowHtml)) !== null) {
    const cs = m[2].match(/colspan=["']?(\d+)/i);
    cells.push({ attr: m[2], body: m[3], colspan: cs ? Number(cs[1]) : 1 });
  }
  return cells;
}

/** Read the month-by-month timetable table under `marker` and map each cell to its months. */
function parseTimetable(panel: string, marker: string, monthMap: Record<string, number>): RawCell[] {
  const table = extractTableAfter(panel, marker);
  if (!table) return [];
  const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
  if (rows.length < 2) return [];
  const header = parseRowCells(rows[0]);
  const months: number[] = [];
  for (const c of header) {
    if (c.colspan > 1) {
      const name = htmlToText(c.body);
      const mn = monthMap[name];
      if (mn) months.push(mn);
    }
  }
  const dataCells = parseRowCells(rows[1]);
  if (months.length === 0 || dataCells.length === 0) return [];
  const total = dataCells.reduce((acc, c) => acc + c.colspan, 0);
  const out: RawCell[] = [];
  let acc = 0;
  for (const c of dataCells) {
    const m0 = Math.round((acc / total) * months.length);
    acc += c.colspan;
    let m1 = Math.round((acc / total) * months.length);
    if (m1 <= m0) m1 = Math.min(months.length, m0 + 1);
    out.push({ months: months.slice(m0, m1), text: htmlToText(c.body) });
  }
  // Guarantee every month lands in exactly one cell (fix rounding gaps).
  const covered = new Set(out.flatMap((c) => c.months));
  for (const mn of months) {
    if (!covered.has(mn)) {
      const idx = months.indexOf(mn);
      const target = out[Math.min(out.length - 1, Math.floor((idx / months.length) * out.length))];
      target.months = [...target.months, mn].sort((a, b) => months.indexOf(a) - months.indexOf(b));
    }
  }
  return out;
}

function parseWeekdayTc(text: string): number | null {
  const m = text.match(/逢(星期[一二三四五六日天])/);
  if (!m) return null;
  const map: Record<string, number> = { 星期一: 1, 星期二: 2, 星期三: 3, 星期四: 4, 星期五: 5, 星期六: 6, 星期日: 0, 星期天: 0 };
  return map[m[1]] ?? null;
}

function parseAltWeekdayTc(text: string): number | null {
  const m = text.match(/[（(]\s*(星期[一二三四五六日天])\s*※/);
  if (!m) return null;
  const map: Record<string, number> = { 星期一: 1, 星期二: 2, 星期三: 3, 星期四: 4, 星期五: 5, 星期六: 6, 星期日: 0, 星期天: 0 };
  return map[m[1]] ?? null;
}

function parseWeekdayEn(text: string): number | null {
  const m = text.match(/Every\s+(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)/i);
  if (!m) return null;
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].findIndex((d) => d.toLowerCase() === m[1].toLowerCase());
}

function parseCleaning(tcPanel: string, enPanel: string): PoolCleaning {
  const tcTable = extractTableAfter(tcPanel, "每周大清潔行動");
  const enTable = extractTableAfter(enPanel, "Weekly Cleansing Operation");
  const tcText = tcTable ? htmlToText(tcTable) : "";
  const enText = enTable ? htmlToText(enTable) : "";
  const weekday = parseWeekdayTc(tcText) ?? parseWeekdayEn(enText);
  const altWeekday = parseAltWeekdayTc(tcText);
  // Blue italic notice inside / right after the cleaning table (e.g. a one-off rescheduled cleansing day).
  const cleanStart = tcPanel.indexOf("每周大清潔行動");
  let noticeTcRaw = "";
  if (cleanStart >= 0) {
    const tStart = tcPanel.indexOf("<table", cleanStart);
    const tEnd = tStart >= 0 ? tcPanel.indexOf("</table>", tStart) : -1;
    const zoneEnd = tEnd >= 0 ? tEnd + 500 : cleanStart + 3000;
    const zone = tcPanel.slice(cleanStart, zoneEnd);
    const nm = zone.match(/<i style="color:blue">([\s\S]*?)<\/i>/i);
    if (nm) {
      const candidate = tidyCjk(htmlToText(nm[1]));
      if (/大清潔|大洗|清潔日|公眾假期/.test(candidate)) noticeTcRaw = candidate;
    }
  }
  const noticeEn = (() => {
    const m = enPanel.match(/<i[^>]*>([^<]*rescheduled[^<]*weekly cleansing[^<]*|[^<]*weekly cleansing[^<]*rescheduled[^<]*)<\/i>/i);
    return m ? tidyEn(decodeEntities(m[1]).replace(/\s+/g, " ")) : "";
  })();
  // Bracket text in the cleaning table: either the public-holiday alternative weekday (… ※)
  // or a custom cleansing window such as Wan Chai's 上午10時至下午4時.
  let windowRange: Session | null = null;
  let noteTc = "";
  let noteEn = "";
  const tcBracket = tcText.match(/[（(]([^（）()]*)[）)]/);
  if (weekday !== null && tcBracket && tcBracket[1].trim() && altWeekday === null) {
    const r = tcBracket[1].match(RANGE_TC);
    if (r) {
      windowRange = parseRangeTc(r[1]);
      if (windowRange) noteTc = tidyCjk(r[1]);
    }
  }
  if (altWeekday !== null) {
    noteTc = `如遇公眾假期，改於${WEEKDAY_TC[altWeekday]}大清潔`;
    const altEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][altWeekday];
    noteEn = `If the regular day is a public holiday, cleansing moves to ${altEn}`;
  } else if (windowRange) {
    const fmt = (mins: number) => {
      const h24 = Math.floor(mins / 60);
      const m = mins % 60;
      const ap = h24 < 12 ? "am" : "pm";
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${h12}:${m < 10 ? "0" + m : m} ${ap}`;
    };
    noteEn = `${fmt(windowRange.start)} – ${fmt(windowRange.end)} cleansing window`;
  }
  const capturedEn = enText.match(/[（(]([^（）()]*)[）)]/);
  if (altWeekday === null && windowRange && capturedEn && !/※/.test(capturedEn[1])) {
    const r = capturedEn[1].match(RANGE_EN);
    if (r) {
      noteEn = `${r[0].replace(/\s+/g, " ").trim()} cleansing window`;
    }
  }
  const noticeTc = windowRange ? "" : noticeTcRaw;
  return { weekday, altWeekday, window: windowRange, noteTc, noteEn, noticeTc, noticeEn };
}

function parseClosures(tcPanel: string, enPanel: string): PoolClosure[] {
  const read = (panel: string, marker: string): string[][] => {
    const table = extractTableAfter(panel, marker);
    if (!table) return [];
    const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
    const out: string[][] = [];
    for (const r of rows) {
      const tds = [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => htmlToText(m[1]));
      if (tds.length === 0) continue;
      if (tds.length === 1) continue; // "沒有相關的公告" / "No related notice"
      if (tds.length >= 4) out.push([tds[0], tds[1], tds[2], tds.slice(3).join(" ")]);
    }
    return out;
  };
  const tc = read(tcPanel, "暫停開放公告");
  const en = read(enPanel, "Notice of Temporary Closure");
  return tc.map((row, i) => ({
    timeTc: tidyCjk(row[0].replace(/\n/g, " ")),
    facilityTc: tidyCjk(row[1].replace(/\n/g, " ")),
    reasonTc: tidyCjk(row[2].replace(/\n/g, " ")),
    remarkTc: tidyCjk(row[3].replace(/\n/g, " ")),
    timeEn: en[i] ? tidyEn(en[i][0].replace(/\n/g, " ")) : tidyCjk(row[0].replace(/\n/g, " ")),
    facilityEn: en[i] ? tidyEn(en[i][1].replace(/\n/g, " ")) : tidyCjk(row[1].replace(/\n/g, " ")),
    reasonEn: en[i] ? tidyEn(en[i][2].replace(/\n/g, " ")) : tidyCjk(row[2].replace(/\n/g, " ")),
    remarkEn: en[i] ? tidyEn(en[i][3].replace(/\n/g, " ")) : tidyCjk(row[3].replace(/\n/g, " ")),
  }));
}

function parseHeatedFacilities(facilities: string): string[] {
  const lines = facilities.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: string[] = [];
  for (const line of lines) {
    if (!line.includes("^")) continue;
    // Name is the text before the first "(" or "（", with * ^ @ markers removed.
    const name = line
      .split(/[（(]/)[0]
      .replace(/[*^@]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (name && !/設施|facilit/i.test(name)) out.push(name);
  }
  return out;
}

export type PoolDetail = {
  nameTc: string;
  nameEn: string;
  addressTc: string;
  addressEn: string;
  phone: string;
  facilitiesTc: string;
  facilitiesEn: string;
  heated: boolean;
  heatedFacilitiesTc: string[];
  heatedFacilitiesEn: string[];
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

export function parseLcsdDetails(tcHtml: string, enHtml: string, urls: { tc: string; en: string }): PoolDetail[] {
  const tcPanels = splitPanels(tcHtml);
  const enPanels = splitPanels(enHtml);
  const out: PoolDetail[] = [];
  const n = tcPanels.length;
  for (let i = 0; i < n; i++) {
    const tc = tcPanels[i];
    const en = enPanels[i] ?? "";
    const nameTc = panelName(tc);
    const nameEn = en ? panelName(en) : nameTc;
    const addressTc = tidyCjk(htmlToText(fieldHtml(tc, "地址")));
    const addressEn = tidyEn(htmlToText(fieldHtml(en, "Address")));
    const phone = htmlToText(fieldHtml(tc, "電話號碼")).replace(/\s+/g, " ").trim() || htmlToText(fieldHtml(en, "Phone No.")).trim();
    const facilitiesTc = tidyCjk(htmlToText(fieldHtml(tc, "設施")));
    const facilitiesEn = tidyEn(htmlToText(fieldHtml(en, "Facilities")));
    const heatedFacilitiesTc = parseHeatedFacilities(htmlToText(fieldHtml(tc, "設施")));
    const heatedFacilitiesEn = parseHeatedFacilities(htmlToText(fieldHtml(en, "Facilities")));
    const tcCells = parseTimetable(tc, "開放時間表", MONTH_TC);
    const enCells = parseTimetable(en, "Winter Opening Schedule", MONTH_EN);
    const months = tcPanels.length > 0 ? extractMonths(tc) : [];
    const plans: PoolMonthPlan[] = tcCells.map((cell, idx) => {
      const parsed = parseCellTc(cell.text);
      return {
        months: cell.months,
        closed: parsed.closed,
        sessions: parsed.sessions,
        weekdaySessions: parsed.weekdaySessions,
        noteTc: cellNoteTc(cell.text),
        noteEn: enCells[idx] ? cellNoteEn(enCells[idx].text) : "",
      };
    });
    const annualMaintTc = tidyCjk(htmlToText(extractTableAfter(tc, "配合每年維修工程的暫停開放時間") ?? ""));
    const annualMaintEn = tidyEn(htmlToText(extractTableAfter(en, "Temporary Closure for Annual Maintenance") ?? ""));
    const photoMatch = tc.match(/<img src="([^"]+)"[^>]*title="相片"/i);
    const cleaning = parseCleaning(tc, en);
    const closures = parseClosures(tc, en);
    out.push({
      nameTc,
      nameEn,
      addressTc,
      addressEn,
      phone,
      facilitiesTc,
      facilitiesEn,
      heated: heatedFacilitiesTc.length > 0,
      heatedFacilitiesTc,
      heatedFacilitiesEn,
      months,
      plans,
      annualMaintTc,
      annualMaintEn,
      cleaning,
      closures,
      photo: photoMatch ? photoMatch[1] : null,
      detailUrlTc: urls.tc,
      detailUrlEn: urls.en,
    });
  }
  return out;
}

function extractMonths(tcPanel: string): number[] {
  const table = extractTableAfter(tcPanel, "開放時間表");
  if (!table) return [];
  const firstRow = table.match(/<tr[^>]*>([\s\S]*?)<\/tr>/i);
  if (!firstRow) return [];
  const months: number[] = [];
  for (const c of parseRowCells(firstRow[1])) {
    if (c.colspan > 1) {
      const mn = MONTH_TC[htmlToText(c.body)];
      if (mn) months.push(mn);
    }
  }
  return months;
}

// ---------------------------------------------------------------------------
// LCSD GeoJSON facilities
// ---------------------------------------------------------------------------

type GeoFeature = {
  properties?: Record<string, string | undefined>;
  geometry?: { coordinates?: [number, number] };
};

export type GeoFacility = {
  nameTc: string;
  nameEn: string;
  addressTc: string;
  addressEn: string;
  district: string;
  detailUrlTc: string;
  detailUrlEn: string;
  lat: number;
  lng: number;
};

function parseGeo(raw: unknown): GeoFacility[] {
  const features = (raw as { features?: GeoFeature[] })?.features ?? [];
  const out: GeoFacility[] = [];
  for (const f of features) {
    const p = f.properties ?? {};
    const lng = Number(f.geometry?.coordinates?.[0] ?? p.LONGITUDE);
    const lat = Number(f.geometry?.coordinates?.[1] ?? p.LATITUDE);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    out.push({
      nameTc: (p.NAME_TC ?? "").trim(),
      nameEn: (p.NAME_EN ?? "").trim(),
      addressTc: (p.ADDRESS_TC ?? "").trim(),
      addressEn: (p.ADDRESS_EN ?? "").trim(),
      district: normalizeDistrict(p.SEARCH01_TC ?? ""),
      detailUrlTc: (p.NSEARCH06_TC ?? "").trim(),
      detailUrlEn: (p.NSEARCH06_EN ?? "").trim(),
      lat,
      lng,
    });
  }
  return out;
}

export const parsePoolsGeo = parseGeo;
export const parseBeachesGeo = parseGeo;

/**
 * 天秀路游泳池 opened 2024-08-28 (after the LCSD GeoJSON snapshot of 2022).
 * Coordinate taken from the LCSD CSDI open-data record for the pool
 * (22.46710912, 114.00266412; 元朗區).
 */
const SUPPLEMENTAL_POOLS: Record<string, { lat: number; lng: number; district: string }> = {
  天秀路游泳池: { lat: 22.46710912, lng: 114.00266412, district: "元朗" },
};

export function findGeoForPool(nameTc: string, list: GeoFacility[]): GeoFacility | undefined {
  const exact = list.find((g) => g.nameTc === nameTc);
  if (exact) return exact;
  const base = nameTc.replace(/\s*\(.*\)\s*$/, "").trim();
  const prefix = list.find((g) => g.nameTc === base || nameTc.startsWith(g.nameTc));
  if (prefix) return prefix;
  const sup = SUPPLEMENTAL_POOLS[nameTc] ?? SUPPLEMENTAL_POOLS[base];
  if (sup) {
    return {
      nameTc,
      nameEn: "",
      addressTc: "",
      addressEn: "",
      district: sup.district,
      detailUrlTc: "",
      detailUrlEn: "",
      lat: sup.lat,
      lng: sup.lng,
    };
  }
  return undefined;
}

export function buildPools(details: PoolDetail[], poolsGeoRaw: unknown, urls: { tc: string; en: string }): Pool[] {
  const geo = parseGeo(poolsGeoRaw);
  const pools: Pool[] = [];
  for (const d of details) {
    const g = findGeoForPool(d.nameTc, geo);
    if (!g) continue;
    const district = normalizeDistrict(g.district);
    const winterMonths = d.plans.filter((p) => p.months.some((m) => m === 11 || m === 12 || m === 1 || m === 2 || m === 3));
    const winterOpen = winterMonths.some((p) => !p.closed && p.sessions.length > 0);
    pools.push({
      id: `pool-${slugify(d.nameEn || d.nameTc)}`,
      kind: "pool",
      nameTc: d.nameTc,
      nameEn: d.nameEn || g.nameEn || d.nameTc,
      district,
      districtEn: DISTRICT_EN[district] ?? district,
      addressTc: d.addressTc || g.addressTc,
      addressEn: d.addressEn || g.addressEn,
      phone: d.phone,
      lat: g.lat,
      lng: g.lng,
      heated: d.heated,
      heatedFacilitiesTc: d.heatedFacilitiesTc,
      heatedFacilitiesEn: d.heatedFacilitiesEn,
      facilitiesTc: d.facilitiesTc,
      facilitiesEn: d.facilitiesEn,
      winterOpen,
      months: d.months,
      plans: d.plans,
      annualMaintTc: d.annualMaintTc,
      annualMaintEn: d.annualMaintEn,
      cleaning: d.cleaning,
      closures: d.closures,
      photo: d.photo,
      detailUrlTc: urls.tc,
      detailUrlEn: urls.en,
    });
  }
  return pools;
}

// ---------------------------------------------------------------------------
// EPD beach water quality RSS
// ---------------------------------------------------------------------------

export type RssItem = { title: string; link: string; pubDate: string; description: string; code: string | null };
export type BeachRss = { items: RssItem[]; pubDate: string };

function parseRssDateMs(text: string): number | null {
  // e.g. "Fri, 18 Dec 2026 15:32:39" (Hong Kong local time)
  const m = text.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const mi = months.indexOf(m[2].toLowerCase());
  if (mi < 0) return null;
  return Date.UTC(Number(m[3]), mi, Number(m[1]), Number(m[4]) - 8, Number(m[5]), Number(m[6]));
}

export function rssDateToIso(text: string): string | null {
  const ms = parseRssDateMs(text);
  if (ms === null) return null;
  return new Date(ms).toISOString();
}

export function parseBeachRss(xml: string): BeachRss {
  const channel = xml.match(/<channel>([\s\S]*?)<\/channel>/i)?.[1] ?? xml;
  const channelDate = channel.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? "";
  const items: RssItem[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  const pick = (block: string, tag: string): string => {
    const mm = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, "i"));
    if (!mm) return "";
    return decodeEntities(mm[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim();
  };
  while ((m = itemRe.exec(channel)) !== null) {
    const block = m[1];
    const link = pick(block, "link");
    const code = link.match(/gradingreport\/([A-Za-z0-9]+)/)?.[1] ?? null;
    items.push({
      title: pick(block, "title"),
      link,
      pubDate: pick(block, "pubDate"),
      description: pick(block, "description"),
      code,
    });
  }
  return { items, pubDate: channelDate.trim() };
}

export type ParsedGrade = { nameTc?: string; nameEn?: string; grade: 1 | 2 | 3 | 4; code: string | null; link: string; publishedAt: string | null };

export function parseGradesTc(rss: BeachRss): ParsedGrade[] {
  const out: ParsedGrade[] = [];
  const map: Record<string, 1 | 2 | 3 | 4> = { 一: 1, 二: 2, 三: 3, 四: 4 };
  for (const it of rss.items) {
    const name = it.title.split("的水質被評為")[0]?.trim() ?? "";
    const gm = it.title.match(/\(([一二三四])級\)/);
    if (!name || !gm) continue;
    out.push({ nameTc: name, grade: map[gm[1]], code: it.code, link: it.link, publishedAt: rssDateToIso(it.pubDate || rss.pubDate) });
  }
  return out;
}

export function parseGradesEn(rss: BeachRss): ParsedGrade[] {
  const out: ParsedGrade[] = [];
  for (const it of rss.items) {
    const name = it.title.split(" water quality was rated as")[0]?.trim() ?? "";
    const gm = it.title.match(/Grade\s*([1-4])/i);
    if (!name || !gm) continue;
    out.push({ nameEn: name, grade: Number(gm[1]) as 1 | 2 | 3 | 4, code: it.code, link: it.link, publishedAt: rssDateToIso(it.pubDate || rss.pubDate) });
  }
  return out;
}

export function buildBeaches(geoRaw: unknown, rssTc: BeachRss, rssEn: BeachRss): Beach[] {
  const geo = parseGeo(geoRaw);
  const gradesTc = parseGradesTc(rssTc);
  const gradesEn = parseGradesEn(rssEn);
  const beaches: Beach[] = [];
  for (const g of geo) {
    const gtc = gradesTc.find((x) => x.nameTc === g.nameTc) ?? gradesTc.find((x) => x.code && x.code === gradesEn.find((e) => e.nameEn === g.nameEn)?.code);
    const gen = gradesEn.find((x) => (gtc?.code && x.code === gtc.code) || x.nameEn === g.nameEn);
    const district = normalizeDistrict(g.district);
    beaches.push({
      id: `beach-${slugify(g.nameEn || g.nameTc)}`,
      kind: "beach",
      nameTc: g.nameTc,
      nameEn: g.nameEn || g.nameTc,
      district,
      districtEn: DISTRICT_EN[district] ?? district,
      addressTc: g.addressTc,
      addressEn: g.addressEn,
      lat: g.lat,
      lng: g.lng,
      grade: gtc?.grade ?? null,
      gradedAt: gtc?.publishedAt ?? null,
      reportUrlTc: gtc?.link ?? null,
      reportUrlEn: gen?.link ?? gtc?.link?.replace("lang=zh", "lang=en") ?? null,
      epdCode: gtc?.code ?? null,
      detailUrlTc: g.detailUrlTc,
      detailUrlEn: g.detailUrlEn,
    });
  }
  return beaches;
}

// ---------------------------------------------------------------------------
// HKO weather (rhrread + warnsum, TC & EN)
// ---------------------------------------------------------------------------

type HkoRhr = {
  updateTime?: string;
  temperature?: { data?: { place?: string; value?: number; unit?: string }[]; recordTime?: string };
  uvindex?: { data?: { place?: string; value?: number; desc?: string }[] };
  humidity?: { data?: { place?: string; value?: number }[] };
};

type HkoWarn = Record<string, { name?: string; code?: string; issueTime?: string }>;

export function parseWeather(rhrTcRaw: unknown, rhrEnRaw: unknown, warnTcRaw: unknown, warnEnRaw: unknown): Weather | null {
  const tc = (rhrTcRaw ?? {}) as HkoRhr;
  const en = (rhrEnRaw ?? {}) as HkoRhr;
  const tcTemps = tc.temperature?.data ?? [];
  const enTemps = en.temperature?.data ?? [];
  const hq = tcTemps.find((t) => t.place === "香港天文台") ?? tcTemps[0];
  const hqEn = enTemps.find((t) => t.place === "Hong Kong Observatory") ?? enTemps[0];
  const uvTc = tc.uvindex?.data?.[0];
  const uvEn = en.uvindex?.data?.[0];
  const humidity = tc.humidity?.data?.[0]?.value ?? null;
  const warnTc = (warnTcRaw ?? {}) as HkoWarn;
  const warnEn = (warnEnRaw ?? {}) as HkoWarn;
  const warnings: WeatherWarning[] = Object.entries(warnTc).map(([code, w]) => ({
    code,
    nameTc: w?.name ?? code,
    nameEn: warnEn[code]?.name ?? w?.name ?? code,
  }));
  return {
    updatedAt: tc.updateTime ?? new Date().toISOString(),
    temperatureC: typeof hq?.value === "number" ? hq.value : null,
    tempPlaceTc: hq?.place ?? "香港天文台",
    tempPlaceEn: hqEn?.place ?? "Hong Kong Observatory",
    uvIndex: typeof uvTc?.value === "number" ? uvTc.value : null,
    uvDescTc: uvTc?.desc ?? "",
    uvDescEn: uvEn?.desc ?? "",
    humidity,
    warnings,
  };
}

export { DISTRICTS };
