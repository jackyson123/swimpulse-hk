"use client";

import {
  AlertTriangle,
  CalendarClock,
  Check,
  Clock,
  Droplets,
  ExternalLink,
  Flame,
  MapPin,
  Navigation,
  Phone,
  Star,
  Timer,
  TramFront,
  Umbrella,
  Waves,
  X,
} from "lucide-react";
import { EPD_ADVISORY_EN, EPD_ADVISORY_TC, GRADE_META, WEEKDAY_EN, WEEKDAY_TC } from "@/lib/swim/constants";
import { dict, pickLang } from "@/lib/swim/i18n";
import { clockEn, formatCountdown, formatDateTimeHk, hhmm, hkParts, openingLabel } from "@/lib/swim/schedule";
import { STATE_TONES, currentSession, gradeDotColor, gradeText, gradeTone, mapsUrl, noticeIsCurrent, poolShortDate, poolStatusLine, stateLabel } from "@/lib/swim/ui";
import type { Beach, Lang, Pool, PoolStatus } from "@/lib/swim/types";

interface DetailCardProps {
  item: Pool | Beach | null;
  status?: PoolStatus;
  lang: Lang;
  nowMs: number;
  favorite: boolean;
  distanceKm: number | null;
  onClose: () => void;
  onToggleFav: (id: string) => void;
  className?: string;
}

function sesText(mins: number, lang: Lang): string {
  return lang === "en-US" ? clockEn(mins) : hhmm(mins);
}

function SessionTimeline({ status, nowMs, lang }: { status: PoolStatus; nowMs: number; lang: Lang }) {
  const t = dict(lang);
  const mins = hkParts(nowMs).mins;
  const cur = currentSession(status, nowMs);
  if (status.todaySessions.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" data-testid="session-timeline">
      {status.todaySessions.map((s, i) => {
        const isNow = status.state === "open" && cur?.index === i;
        const isPast = mins >= s.end;
        const inCleaningGap =
          status.cleaningToday &&
          status.cleaningWindow !== null &&
          s.end > status.cleaningWindow.start &&
          s.start < status.cleaningWindow.end;
        return (
          <span
            key={`${s.start}-${s.end}-${i}`}
            className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 font-mono text-[11px] font-bold ${
              isNow
                ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-emerald-200"
                : isPast
                  ? "border-slate-200 bg-slate-50 text-slate-400 line-through dark:border-night-600 dark:bg-night-800 dark:text-slate-500"
                  : inCleaningGap
                    ? "border-amber-300 bg-amber-50 text-amber-800 line-through dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-200"
                    : "border-aqua-200 bg-aqua-50/70 text-aqua-900 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
            }`}
          >
            <span>{pickLang(lang, `第${i + 1}節`, `S${i + 1}`)}</span>
            <span>
              {sesText(s.start, lang)}–{sesText(s.end, lang)}
            </span>
          </span>
        );
      })}
      {status.cleaningToday && status.cleaningWindow && (
        <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-100 px-2 py-1 font-mono text-[11px] font-bold text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200">
          <Timer className="h-3 w-3" />
          {pickLang(lang, "大清潔", "Cleansing")} {sesText(status.cleaningWindow.start, lang)}–{sesText(status.cleaningWindow.end, lang)}
        </span>
      )}
      <span className="sr-only">{t.now}</span>
    </div>
  );
}

function PoolDetail({ pool, status, lang, nowMs }: { pool: Pool; status?: PoolStatus; lang: Lang; nowMs: number }) {
  const t = dict(lang);
  const mins = hkParts(nowMs).mins;
  const tone = status ? STATE_TONES[status.state] : null;
  const monthsText = (pool.months.length ? pool.months : [11, 12, 1, 2, 3, 4, 5]).map((m) => pickLang(lang, `${m}月`, `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`));
  void monthsText;

  return (
    <>
      {/* live status hero */}
      {status && (
        <div className={`mt-3 rounded-2xl border p-3 ${tone!.badge.replace("text-", "border-").split(" ")[0]} border-aqua-100 bg-aqua-50/60 dark:border-night-600 dark:bg-night-800/70`} data-testid="detail-status" data-state={status.state}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold ${tone!.badge}`}>
              <span className={`h-2 w-2 rounded-full ${tone!.dot} ${status.state === "open" ? "animate-pulse" : ""}`} />
              {stateLabel(status.state, lang)}
            </span>
            <span className="text-[13px] font-bold text-aqua-950 dark:text-aqua-50">{poolStatusLine(pool, status, nowMs, lang)}</span>
          </div>
          {status.state === "open" && status.nextChange && status.nextChange.to === "closed" && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-aqua-800/80 dark:text-aqua-200/80">
              <Clock className="h-3.5 w-3.5" />
              {t.countdown} {formatCountdown(status.nextChange.at - mins, lang)} · {pickLang(lang, "之後", "then")} {sesText(status.nextChange.at, lang)} {pickLang(lang, "休池時段", "session break")}
            </p>
          )}
          {status.state === "open" && status.nextChange && status.nextChange.to === "cleaning" && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5" />
              {pickLang(lang, `注意：今日係大清潔日，${sesText(status.nextChange.at, lang)} 起暫停開放至第二節完結`, `Heads-up: today is the cleansing day — closed from ${sesText(status.nextChange.at, lang)} to the end of the 2nd session`)}
            </p>
          )}
          {status.state === "cleaning" && status.cleaningWindow && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
              <Timer className="h-3.5 w-3.5" />
              {status.nextChange?.to === "open"
                ? pickLang(lang, `大清潔至 ${sesText(status.cleaningWindow.end, lang)}，隨即重開`, `Cleansing until ${sesText(status.cleaningWindow.end, lang)}, reopens right after`)
                : status.nextOpening && status.nextOpening.dayOffset === 0
                  ? pickLang(lang, `大清潔至 ${sesText(status.cleaningWindow.end, lang)}，下一節 ${sesText(status.nextOpening.start, lang)} 重開`, `Cleansing until ${sesText(status.cleaningWindow.end, lang)}, next session ${sesText(status.nextOpening.start, lang)}`)
                  : ""}
            </p>
          )}
          {status.state === "closed" && status.nextOpening && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-aqua-800/80 dark:text-aqua-200/80">
              <CalendarClock className="h-3.5 w-3.5" />
              {t.nextSession} {openingLabel(status.nextOpening, nowMs, lang)}
              {status.nextOpening.dayOffset === 0 && (
                <span className="font-mono">
                  · {t.countdown} {formatCountdown(status.nextOpening.start - mins, lang)}
                </span>
              )}
            </p>
          )}
          <SessionTimeline status={status} nowMs={nowMs} lang={lang} />
        </div>
      )}

      {/* heated facilities */}
      {pool.heated && (
        <div className="mt-3 rounded-2xl border border-orange-200/80 bg-orange-50/70 p-3 dark:border-orange-500/30 dark:bg-orange-500/10">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-800 dark:text-orange-200">
            <Flame className="h-3.5 w-3.5" />
            {t.heatedFacilities} · {pool.heatedFacilitiesTc.length} {t.heatedCount}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {(lang === "en-US" && pool.heatedFacilitiesEn.length > 0 ? pool.heatedFacilitiesEn : pool.heatedFacilitiesTc).map((f) => (
              <span key={f} className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-orange-900 shadow-chip dark:bg-night-800 dark:text-orange-200">
                {f}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* weekly cleaning */}
      {pool.cleaning.weekday !== null && (
        <div className="mt-3 rounded-2xl border border-aqua-100 bg-white/80 p-3 dark:border-night-600 dark:bg-night-800/70">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-aqua-900 dark:text-aqua-100">
            <Timer className="h-3.5 w-3.5" />
            {t.weeklyCleaning} · {pickLang(lang, `逢${WEEKDAY_TC[pool.cleaning.weekday]}`, `Every ${WEEKDAY_EN[pool.cleaning.weekday]}`)}
          </div>
          <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-aqua-800/80 dark:text-aqua-200/80">{t.cleaningPolicy}</p>
          {(pool.cleaning.noteTc || pool.cleaning.noteEn) && (
            <p className="mt-1 text-[11.5px] font-bold text-amber-800 dark:text-amber-200">
              ※ {pickLang(lang, pool.cleaning.noteTc, pool.cleaning.noteEn)}
            </p>
          )}
          {(pool.cleaning.noticeTc || pool.cleaning.noticeEn) && noticeIsCurrent(pool.cleaning.noticeTc, nowMs) && (
            <p className="mt-1 text-[11.5px] font-medium text-sky-800 dark:text-sky-300">※ {pickLang(lang, pool.cleaning.noticeTc, pool.cleaning.noticeEn)}</p>
          )}
        </div>
      )}

      {/* winter timetable */}
      <div className="mt-3 rounded-2xl border border-aqua-100 bg-white/80 p-3 dark:border-night-600 dark:bg-night-800/70">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-aqua-900 dark:text-aqua-100">
          <CalendarClock className="h-3.5 w-3.5" />
          {t.winterTimetable}
        </div>
        <div className="mt-2 space-y-1.5" data-testid="timetable">
          {pool.plans.map((plan, i) => (
            <div key={i} className="rounded-xl bg-aqua-50/60 px-2.5 py-2 dark:bg-night-700/50">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-aqua-600 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-white">
                  {plan.months.map((m) => pickLang(lang, `${m}月`, `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}`)).join(" · ")}
                </span>
                {plan.closed ? (
                  <span className="text-[12px] font-extrabold text-rose-700 dark:text-rose-300">{t.maintenanceText}</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-1 font-mono text-[11.5px] font-bold text-aqua-950 dark:text-aqua-50">
                    {plan.sessions.map((s, j) => (
                      <span key={j} className="rounded-md bg-white px-1.5 py-0.5 shadow-chip dark:bg-night-800">
                        {sesText(s.start, lang)}–{sesText(s.end, lang)}
                      </span>
                    ))}
                  </span>
                )}
              </div>
              {(plan.noteTc || plan.noteEn) && (
                <p className="mt-1 text-[11px] font-medium leading-relaxed text-aqua-800/80 dark:text-aqua-200/80">
                  {pickLang(lang, plan.noteTc, plan.noteEn)}
                </p>
              )}
            </div>
          ))}
        </div>
        {(pool.annualMaintTc || pool.annualMaintEn) && (
          <p className="mt-2 border-t border-dashed border-aqua-100 pt-1.5 text-[11px] font-medium text-aqua-800/75 dark:border-night-600 dark:text-aqua-200/75">
            <span className="font-bold">{t.annualMaintenance}：</span>
            {pickLang(lang, pool.annualMaintTc, pool.annualMaintEn).replace(/\n/g, " · ")}
          </p>
        )}
      </div>

      {/* closure notices */}
      <div className="mt-3 rounded-2xl border border-aqua-100 bg-white/80 p-3 dark:border-night-600 dark:bg-night-800/70">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-aqua-900 dark:text-aqua-100">
          <AlertTriangle className="h-3.5 w-3.5" />
          {t.closures}
          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">{pool.closures.length}</span>
        </div>
        {pool.closures.length === 0 ? (
          <p className="mt-1 text-[11.5px] font-medium text-aqua-800/70 dark:text-aqua-200/70">{t.closuresEmpty}</p>
        ) : (
          <ul className="mt-1.5 space-y-1.5">
            {pool.closures.map((c, i) => (
              <li key={i} className="rounded-xl bg-rose-50/70 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
                <span className="font-mono font-bold">{pickLang(lang, c.timeTc, c.timeEn)}</span>
                <span className="mx-1">·</span>
                <span className="font-bold">{pickLang(lang, c.facilityTc, c.facilityEn)}</span>
                <span className="mx-1">·</span>
                <span>{pickLang(lang, c.reasonTc, c.reasonEn)}</span>
                {(c.remarkTc || c.remarkEn) && (
                  <span className="mt-0.5 block font-medium opacity-85">{pickLang(lang, c.remarkTc, c.remarkEn)}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* facilities text */}
      {(pool.facilitiesTc || pool.facilitiesEn) && (
        <details className="group mt-3 rounded-2xl border border-aqua-100 bg-white/80 p-3 dark:border-night-600 dark:bg-night-800/70">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-extrabold text-aqua-900 dark:text-aqua-100">
            <span className="flex items-center gap-1.5">
              <Waves className="h-3.5 w-3.5" />
              {t.facilities}
            </span>
            <span className="text-[10px] font-bold text-aqua-600 group-open:hidden dark:text-aqua-300">＋</span>
            <span className="hidden text-[10px] font-bold text-aqua-600 group-open:inline dark:text-aqua-300">－</span>
          </summary>
          <p className="mt-2 whitespace-pre-line text-[11.5px] leading-relaxed text-aqua-800/85 dark:text-aqua-200/85">
            {pickLang(lang, pool.facilitiesTc, pool.facilitiesEn)}
          </p>
        </details>
      )}
    </>
  );
}

function BeachDetail({ beach, lang }: { beach: Beach; lang: Lang }) {
  const t = dict(lang);
  return (
    <>
      <div className="mt-3 rounded-2xl border border-teal-100 bg-teal-50/60 p-3 dark:border-teal-500/30 dark:bg-teal-500/10" data-testid="detail-grade" data-grade={beach.grade ?? "none"}>
        <div className="flex items-center gap-3">
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-lift"
            style={{ backgroundColor: gradeDotColor(beach.grade) }}
          >
            {beach.grade ?? "—"}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wide text-teal-800/70 dark:text-teal-200/70">{t.beachGradeTitle}</div>
            <div className="text-base font-extrabold text-teal-950 dark:text-teal-50">
              {beach.grade ? gradeText(beach.grade, lang) : t.notGraded}
            </div>
            {beach.grade && beach.gradedAt && (
              <div className="text-[11.5px] font-semibold text-teal-800/80 dark:text-teal-200/80">
                {t.gradedOn}：{formatDateTimeHk(beach.gradedAt, lang)}
              </div>
            )}
          </div>
          {beach.grade && (
            <span className={`ml-auto hidden shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold sm:inline-flex ${gradeTone(beach.grade)}`}>
              <Droplets className="h-3 w-3" />
              {pickLang(lang, GRADE_META[beach.grade].shortTc, GRADE_META[beach.grade].shortEn)}
            </span>
          )}
        </div>

        {beach.grade === 1 && <p className="mt-2 text-[11.5px] font-bold text-emerald-800 dark:text-emerald-200">{t.grade1Info}</p>}
        {beach.grade === null && <p className="mt-2 text-[11.5px] font-medium leading-relaxed text-teal-900/80 dark:text-teal-200/80">{t.beachNoGradeNote}</p>}

        <div className="mt-2 rounded-xl bg-white/80 p-2.5 text-[11.5px] font-medium leading-relaxed text-aqua-900/85 dark:bg-night-800/70 dark:text-aqua-100/85">
          <span className="font-extrabold">{t.epdAdvisoryTitle}：</span>
          {pickLang(lang, EPD_ADVISORY_TC, EPD_ADVISORY_EN)}
        </div>

        {(beach.reportUrlTc || beach.reportUrlEn) && (
          <a
            href={pickLang(lang, beach.reportUrlTc, beach.reportUrlEn) ?? beach.reportUrlEn ?? "#"}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-bold text-teal-800 underline decoration-teal-300 underline-offset-2 hover:text-teal-950 dark:text-teal-200"
          >
            <ExternalLink className="h-3 w-3" />
            {t.gradeReport}（{beach.epdCode ?? ""}）
          </a>
        )}
      </div>

      <p className="mt-3 rounded-2xl border border-aqua-100 bg-white/80 p-3 text-[11.5px] font-medium leading-relaxed text-aqua-800/80 dark:border-night-600 dark:bg-night-800/70 dark:text-aqua-200/80">
        {t.winterNotGradedNote}
      </p>
    </>
  );
}

export default function DetailCard({ item, status, lang, nowMs, favorite, distanceKm, onClose, onToggleFav, className = "" }: DetailCardProps) {
  const t = dict(lang);
  if (!item) return null;
  const isPool = item.kind === "pool";
  const pool = isPool ? (item as Pool) : null;
  const beach = !isPool ? (item as Beach) : null;
  const nameMain = pickLang(lang, item.nameTc, item.nameEn);
  const nameAlt = pickLang(lang, item.nameEn, item.nameTc);
  const district = pickLang(lang, item.district, item.districtEn);
  const address = pickLang(lang, item.addressTc, item.addressEn);
  const detailUrl = pickLang(lang, item.detailUrlTc, item.detailUrlEn) ?? item.detailUrlEn ?? item.detailUrlTc;

  return (
    <aside
      className={`flex flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/95 shadow-lift backdrop-blur-md dark:border-night-600 dark:bg-night-850/95 ${className}`}
      data-testid="detail-card"
      aria-label={nameMain}
    >
      <div className="sp-scroll min-h-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-start gap-2">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-chip ${
              isPool
                ? pool?.heated
                  ? "bg-gradient-to-br from-orange-400 to-rose-500"
                  : "bg-gradient-to-br from-aqua-400 to-aqua-700"
                : ""
            }`}
            style={beach ? { backgroundColor: gradeDotColor(beach.grade) } : undefined}
          >
            {isPool ? <Waves className="h-6 w-6" strokeWidth={2.4} /> : <Umbrella className="h-6 w-6" strokeWidth={2.4} />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1">
              <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${isPool ? "bg-aqua-100 text-aqua-800 dark:bg-aqua-500/20 dark:text-aqua-200" : "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"}`}>
                {isPool ? t.kindPool : t.kindBeach}
              </span>
              {pool?.heated && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10.5px] font-extrabold text-orange-800 dark:bg-orange-500/20 dark:text-orange-200">
                  <Flame className="h-3 w-3" />
                  {t.heated}
                </span>
              )}
              {distanceKm !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-sky-800 dark:bg-sky-500/15 dark:text-sky-200">
                  <MapPin className="h-3 w-3" />
                  {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`}
                </span>
              )}
            </div>
            <h2 className="mt-1 break-words text-lg font-extrabold leading-tight text-aqua-950 dark:text-aqua-50" data-testid="detail-name">
              {nameMain}
            </h2>
            {nameAlt !== nameMain && <p className="text-xs font-semibold text-aqua-700/70 dark:text-aqua-300/70">{nameAlt}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleFav(item.id)}
              aria-label={favorite ? t.favorited : t.favorite}
              aria-pressed={favorite}
              data-testid="detail-fav"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                favorite
                  ? "border-sand-400 bg-sand-100 text-sand-600 dark:border-sand-500/60 dark:bg-sand-500/20 dark:text-sand-300"
                  : "border-aqua-100 bg-white text-aqua-600 hover:border-sand-400 hover:text-sand-500 dark:border-night-600 dark:bg-night-800 dark:text-aqua-200"
              }`}
            >
              <Star className="h-4 w-4" fill={favorite ? "currentColor" : "none"} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              data-testid="detail-close"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-aqua-100 bg-white text-aqua-700 transition hover:border-rose-300 hover:text-rose-600 dark:border-night-600 dark:bg-night-800 dark:text-aqua-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-1.5 text-xs font-semibold text-aqua-800/80 dark:text-aqua-200/80">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {district} · {address}
          </span>
        </div>

        {isPool && pool ? (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-aqua-800 dark:text-aqua-200">
              {pool.phone && (
                <a href={`tel:${pool.phone.replace(/[^0-9+]/g, "")}`} className="inline-flex items-center gap-1 rounded-full bg-aqua-50 px-2.5 py-1 hover:bg-aqua-100 dark:bg-night-700 dark:hover:bg-night-600">
                  <Phone className="h-3 w-3" />
                  {pool.phone}
                </a>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
                <Check className="h-3 w-3" />
                {pickLang(lang, `冬季${pool.winterOpen ? "開放" : "暫停"}`, pool.winterOpen ? "Open in winter" : "Closed in winter")}
              </span>
            </div>
            <PoolDetail pool={pool} status={status} lang={lang} nowMs={nowMs} />
          </>
        ) : beach ? (
          <>
            <BeachDetail beach={beach} lang={lang} />
          </>
        ) : null}
      </div>

      <div className="border-t border-aqua-100/80 bg-white/90 p-3 dark:border-night-600/70 dark:bg-night-900/90">
        <div className="flex flex-wrap gap-2">
          <a
            href={mapsUrl(item.lat, item.lng, "walking")}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-gradient-to-r from-aqua-500 to-aqua-700 px-2.5 py-2 text-xs font-extrabold text-white shadow-glow transition hover:-translate-y-px hover:brightness-105 active:translate-y-0"
            data-testid="maps-walking"
          >
            <Navigation className="h-3.5 w-3.5" />
            {t.navigateShort}
          </a>
          <a
            href={mapsUrl(item.lat, item.lng, "transit")}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-aqua-200 bg-white px-2.5 py-2 text-xs font-extrabold text-aqua-800 transition hover:-translate-y-px hover:border-aqua-400 hover:shadow-chip active:translate-y-0 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
          >
            <TramFront className="h-3.5 w-3.5" />
            {t.transitShort}
          </a>
          {detailUrl && (
            <a
              href={detailUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-aqua-200 bg-white px-2.5 py-2 text-xs font-extrabold text-aqua-800 transition hover:-translate-y-px hover:border-aqua-400 hover:shadow-chip active:translate-y-0 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
              data-testid="official-link"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.officialSiteShort}
            </a>
          )}
        </div>
        <p className="mt-2 text-center text-[10px] font-medium text-aqua-700/60 dark:text-aqua-300/60">
          {t.consultOfficial} · {pickLang(lang, "評級日期", "Graded")}: {beach ? poolShortDate(beach.gradedAt, lang) : "—"}
        </p>
      </div>
    </aside>
  );
}
