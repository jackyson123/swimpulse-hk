"use client";

import { CalendarClock, Droplets, Flame, Star, Umbrella, Waves } from "lucide-react";
import { dict, pickLang } from "@/lib/swim/i18n";
import { dateKey, hkParts, shiftDate, isPublicHoliday, effectiveCleaningWeekday } from "@/lib/swim/schedule";
import { STATE_TONES, gradeDotColor, gradeText, gradeTone, itemName, poolStatusLine, shortDateDm, stateLabel } from "@/lib/swim/ui";
import type { Beach, Lang, Pool, PoolStatus } from "@/lib/swim/types";

interface ItemCardProps {
  item: Pool | Beach;
  status?: PoolStatus;
  lang: Lang;
  nowMs: number;
  selected: boolean;
  favorite: boolean;
  distanceKm: number | null;
  onSelect: (id: string) => void;
  onToggleFav: (id: string) => void;
}

function cleaningHint(pool: Pool, nowMs: number): "today" | "tomorrow" | null {
  const { y, m, d, wd } = hkParts(nowMs);
  const eff = effectiveCleaningWeekday(pool, y, m, d);
  if (eff === null) return null;
  if (eff === wd) return "today";
  const tmr = shiftDate(y, m, d, 1);
  if (effectiveCleaningWeekday(pool, tmr.y, tmr.m, tmr.d) === tmr.wd) return "tomorrow";
  void dateKey; void isPublicHoliday;
  return null;
}

export default function ItemCard({
  item,
  status,
  lang,
  nowMs,
  selected,
  favorite,
  distanceKm,
  onSelect,
  onToggleFav,
}: ItemCardProps) {
  const t = dict(lang);
  const isPool = item.kind === "pool";
  const pool = isPool ? (item as Pool) : null;
  const beach = !isPool ? (item as Beach) : null;
  const name = itemName(item, lang);
  const district = pickLang(lang, item.district, item.districtEn);
  const address = pickLang(lang, item.addressTc, item.addressEn);

  const tone = pool && status ? STATE_TONES[status.state] : null;
  const hint = pool ? cleaningHint(pool, nowMs) : null;

  const iconBg = pool
    ? pool.heated
      ? "bg-gradient-to-br from-orange-400 via-orange-500 to-rose-500 text-white"
      : "bg-gradient-to-br from-aqua-400 via-aqua-500 to-aqua-700 text-white"
    : "";
  const beachBg = beach
    ? beach.grade
      ? ""
      : "bg-gradient-to-br from-teal-400 to-teal-600 text-white"
    : "";

  const distanceLabel = distanceKm !== null ? (distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`) : null;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(item.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item.id);
        }
      }}
      aria-pressed={selected}
      data-testid={`card-${item.id}`}
      data-kind={item.kind}
      data-district={item.district}
      className={`group relative flex w-full cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-aqua-400 ${
        selected
          ? "border-aqua-500 bg-aqua-50/80 shadow-glow ring-2 ring-aqua-400/30 dark:border-aqua-400 dark:bg-night-700"
          : "border-white/70 bg-white/85 shadow-card hover:border-aqua-300 dark:border-night-700/80 dark:bg-night-800/80"
      }`}
    >
      <span
        className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-chip ${isPool ? iconBg : beachBg}`}
        style={beach && beach.grade ? { backgroundColor: gradeDotColor(beach.grade), color: "#fff" } : undefined}
      >
        {isPool ? <Waves className="h-5 w-5" strokeWidth={2.4} /> : <Umbrella className="h-5 w-5" strokeWidth={2.4} />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2 sm:pr-8">
          <h3 className="min-w-0 break-words text-[15px] font-extrabold leading-snug text-aqua-950 dark:text-aqua-50">
            {name}
          </h3>
          {isPool && status ? (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${tone!.badge}`}
              data-testid={`status-${item.id}`}
              data-state={status.state}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${tone!.dot} ${status.state === "open" ? "animate-pulse" : ""}`} />
              {stateLabel(status.state, lang)}
            </span>
          ) : beach ? (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                beach.grade ? gradeTone(beach.grade) : "bg-teal-50 text-teal-800 dark:bg-teal-500/20 dark:text-teal-200"
              }`}
              data-testid={`grade-${item.id}`}
            >
              <Droplets className="h-3 w-3" />
              {beach.grade ? gradeText(beach.grade, lang) : t.notGraded}
            </span>
          ) : null}
        </div>

        <p className="mt-0.5 truncate text-xs font-medium text-aqua-800/70 dark:text-aqua-200/70">
          {district} · {address}
        </p>

        {pool && status && (
          <p className="mt-1 text-xs font-semibold text-aqua-900/90 dark:text-aqua-100/90" data-testid={`statusline-${item.id}`}>
            {poolStatusLine(pool, status, nowMs, lang)}
          </p>
        )}
        {beach && (
          <p className="mt-1 text-xs font-semibold text-aqua-900/90 dark:text-aqua-100/90">
            {beach.grade ? `${t.gradedOn} ${shortDateDm(beach.gradedAt)}` : t.notGraded}
          </p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {pool?.heated && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-[10.5px] font-bold text-orange-800 dark:bg-orange-500/20 dark:text-orange-200">
              <Flame className="h-3 w-3" />
              {t.heated}
            </span>
          )}
          {pool && hint === "today" && status?.state !== "maintenance" && status?.state !== "offseason" && status?.state !== "lny" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
              <CalendarClock className="h-3 w-3" />
              {t.cleaningDayToday}
            </span>
          )}
          {pool && hint === "tomorrow" && status?.state !== "maintenance" && status?.state !== "offseason" && status?.state !== "lny" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
              <CalendarClock className="h-3 w-3" />
              {t.cleaningSoon}
            </span>
          )}
          {pool && pool.closures.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
              {t.closures} {pool.closures.length}
            </span>
          )}
          {distanceLabel && (
            <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-sky-800 dark:bg-sky-500/15 dark:text-sky-200">
              {distanceLabel}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFav(item.id);
        }}
        aria-label={favorite ? t.favorited : t.favorite}
        aria-pressed={favorite}
        data-testid={`fav-${item.id}`}
        className={`absolute right-2 top-2 hidden h-8 w-8 items-center justify-center rounded-full transition group-hover:flex sm:flex ${
          favorite
            ? "bg-sand-100 text-sand-600 dark:bg-sand-500/20 dark:text-sand-300"
            : "bg-white/0 text-aqua-300 hover:bg-white hover:text-sand-500 dark:text-aqua-500/60 dark:hover:bg-night-700"
        }`}
      >
        <Star className="h-4 w-4" fill={favorite ? "currentColor" : "none"} />
      </button>
    </article>
  );
}
