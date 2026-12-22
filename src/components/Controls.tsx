"use client";

import { useMemo } from "react";
import { Droplets, Flame, Info, LayoutGrid, LocateFixed, MapPin, Search, Star, Umbrella, Waves, X } from "lucide-react";
import { DISTRICTS } from "@/lib/swim/constants";
import { dict, pickLang } from "@/lib/swim/i18n";
import type { Lang } from "@/lib/swim/types";

export type FilterKey = "all" | "pool" | "beach" | "heated" | "openNow" | "grade1" | "fav";

interface ControlsProps {
  lang: Lang;
  query: string;
  onQuery: (v: string) => void;
  filter: FilterKey;
  onFilter: (f: FilterKey) => void;
  district: string;
  onDistrict: (d: string) => void;
  filterCounts: Record<FilterKey, number>;
  districtCounts: Record<string, number>;
  nearMe: boolean;
  locating: boolean;
  onNearMe: () => void;
  geoMessage: string | null;
  resultsCount: number;
  totalCount: number;
}

export default function Controls({
  lang,
  query,
  onQuery,
  filter,
  onFilter,
  district,
  onDistrict,
  filterCounts,
  districtCounts,
  nearMe,
  locating,
  onNearMe,
  geoMessage,
  resultsCount,
  totalCount,
}: ControlsProps) {
  const t = dict(lang);

  const pills = useMemo(
    () =>
      [
        { key: "all" as FilterKey, label: t.filterAll, icon: LayoutGrid, tone: "aqua" },
        { key: "pool" as FilterKey, label: t.filterPool, icon: Waves, tone: "aqua" },
        { key: "beach" as FilterKey, label: t.filterBeach, icon: Umbrella, tone: "teal" },
        { key: "heated" as FilterKey, label: t.filterHeated, icon: Flame, tone: "orange" },
        { key: "openNow" as FilterKey, label: t.filterOpen, icon: MapPin, tone: "emerald" },
        { key: "grade1" as FilterKey, label: t.filterGrade1, icon: Droplets, tone: "sky" },
        { key: "fav" as FilterKey, label: t.filterFav, icon: Star, tone: "sand" },
      ] as const,
    [t],
  );

  const toneActive: Record<string, string> = {
    aqua: "border-aqua-500 bg-aqua-600 text-white shadow-glow",
    teal: "border-teal-500 bg-teal-600 text-white shadow-glow",
    orange: "border-orange-500 bg-orange-500 text-white shadow-glow",
    emerald: "border-emerald-500 bg-emerald-600 text-white shadow-glow",
    sky: "border-sky-500 bg-sky-600 text-white shadow-glow",
    sand: "border-sand-500 bg-sand-500 text-white shadow-sand",
  };

  return (
    <section
      className="rounded-3xl border border-white/70 bg-white/85 p-3 shadow-card backdrop-blur-sm dark:border-night-700/70 dark:bg-night-800/75 sm:p-4"
      aria-label="filters"
      data-testid="controls"
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-2xl border border-aqua-100 bg-aqua-50/70 px-3 text-sm text-aqua-950 transition focus-within:border-aqua-400 focus-within:bg-white focus-within:shadow-glow dark:border-night-600 dark:bg-night-800 dark:text-aqua-50 dark:focus-within:bg-night-700">
          <Search className="pointer-events-none h-4 w-4 shrink-0 text-aqua-600 dark:text-aqua-300" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            data-testid="search-input"
            className="w-full min-w-0 bg-transparent py-2 outline-none placeholder:text-aqua-800/45 dark:placeholder:text-aqua-200/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQuery("")}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-aqua-700 shadow-chip transition hover:bg-white dark:bg-night-700 dark:text-aqua-200"
              aria-label={t.clear}
              data-testid="search-clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </label>

        <button
          type="button"
          onClick={onNearMe}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border px-3.5 text-sm font-bold transition hover:-translate-y-px active:translate-y-0 ${
            nearMe
              ? "border-emerald-500 bg-emerald-600 text-white shadow-glow"
              : "border-aqua-200 bg-white text-aqua-800 hover:border-aqua-400 hover:shadow-chip dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
          }`}
          aria-pressed={nearMe}
          data-testid="near-me"
        >
          <LocateFixed className={`h-4 w-4 ${locating ? "animate-spin" : ""}`} />
          {locating ? t.locating : nearMe ? t.nearMeOn : t.nearMe}
        </button>

        <span className="ml-auto shrink-0 rounded-full bg-sand-100 px-3 py-1.5 text-xs font-bold text-sand-600 dark:bg-night-700 dark:text-sand-300" data-testid="result-count">
          {resultsCount} {t.results} · {t.of} {totalCount}
        </span>
      </div>

      {geoMessage && (
        <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200" role="status">
          <Info className="h-3.5 w-3.5 shrink-0" />
          {geoMessage}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5" data-testid="filter-pills">
        {pills.map((pill) => {
          const Icon = pill.icon;
          const active = filter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => onFilter(pill.key)}
              aria-pressed={active}
              data-testid={`filter-${pill.key}`}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-bold transition duration-200 hover:-translate-y-px active:translate-y-0 ${
                active
                  ? toneActive[pill.tone]
                  : "border-aqua-100 bg-white/85 text-aqua-900 hover:border-aqua-300 hover:shadow-chip dark:border-night-600 dark:bg-night-800/80 dark:text-aqua-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] leading-none ${
                  active ? "bg-white/25 text-white" : "bg-aqua-50 text-aqua-700 dark:bg-night-700 dark:text-aqua-200"
                }`}
              >
                {filterCounts[pill.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 border-t border-dashed border-aqua-100 pt-2.5 dark:border-night-600/70">
        <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-aqua-700/70 dark:text-aqua-300/70">
          <MapPin className="h-3 w-3" />
          {t.districts}
        </div>
        <div className="sp-rail mt-1.5 flex items-center gap-1.5 overflow-x-auto pb-1" data-testid="district-rail">
          <button
            type="button"
            onClick={() => onDistrict("all")}
            aria-pressed={district === "all"}
            className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition ${
              district === "all"
                ? "border-aqua-600 bg-aqua-600 text-white shadow-glow"
                : "border-aqua-100 bg-white/85 text-aqua-900 hover:border-aqua-300 dark:border-night-600 dark:bg-night-800/80 dark:text-aqua-100"
            }`}
            data-testid="district-all"
          >
            {t.allDistricts}
            <span className={`font-mono text-[10px] ${district === "all" ? "text-white/80" : "text-aqua-600 dark:text-aqua-300"}`}>{totalCount}</span>
          </button>
          {DISTRICTS.map((d) => {
            const active = district === d.key;
            const count = districtCounts[d.key] ?? 0;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => onDistrict(active ? "all" : d.key)}
                aria-pressed={active}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold transition ${
                  active
                    ? "border-aqua-600 bg-aqua-600 text-white shadow-glow"
                    : "border-aqua-100 bg-white/85 text-aqua-900 hover:border-aqua-300 dark:border-night-600 dark:bg-night-800/80 dark:text-aqua-100"
                }`}
                data-testid={`district-${d.key}`}
              >
                {pickLang(lang, d.key, d.en)}
                <span className={`font-mono text-[10px] ${active ? "text-white/80" : "text-aqua-600 dark:text-aqua-300"}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
