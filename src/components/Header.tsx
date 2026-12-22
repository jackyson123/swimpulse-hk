"use client";

import { Clock, Languages, Moon, Sun, ThermometerSun, TriangleAlert, Waves } from "lucide-react";
import { dict, pickLang } from "@/lib/swim/i18n";
import { hhmm, hkParts } from "@/lib/swim/schedule";
import type { Lang, SwimFeed } from "@/lib/swim/types";

interface HeaderProps {
  feed: SwimFeed;
  nowMs: number;
  lang: Lang;
  onLang: (lang: Lang) => void;
  dark: boolean;
  onToggleTheme: () => void;
}

export default function Header({ feed, nowMs, lang, onLang, dark, onToggleTheme }: HeaderProps) {
  const t = dict(lang);
  const weather = feed.weather;
  const hkNow = hhmm(hkParts(nowMs).mins);
  const warnings = weather?.warnings ?? [];
  const sourceLabel = feed.source === "live" ? t.live : feed.source === "cached" ? t.cached : t.snapshot;

  return (
    <header className="sticky top-0 z-30 border-b border-aqua-100/80 bg-white/85 shadow-[0_8px_30px_-24px_rgba(8,41,53,0.5)] backdrop-blur-md dark:border-night-700/70 dark:bg-night-900/85">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-5">
        <a href="#top" className="flex min-w-0 items-center gap-2.5" aria-label={t.brandTitle}>
          <span className="sp-wave-band flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-aqua-500 via-aqua-600 to-aqua-800 text-white shadow-glow sm:h-11 sm:w-11">
            <Waves className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} />
          </span>
          <span className="min-w-0">
            <h1 className="sp-brand-text truncate text-[17px] font-extrabold leading-tight tracking-tight sm:text-[22px]">
              {pickLang(lang, "香港泳池・泳灘實況通", "香港泳池・泳灘實況通")}
            </h1>
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-aqua-700/80 dark:text-aqua-300/80 sm:text-[11.5px]">
              <span>SwimPulse HK</span>
              <span className="hidden h-1 w-1 rounded-full bg-sand-500 sm:inline-block" />
              <span className="hidden normal-case tracking-normal text-sand-600 dark:text-sand-400 sm:inline">
                {feed.source === "live" ? t.sourceLive : t.sourceFallback}
              </span>
            </p>
          </span>
        </a>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {weather && (
            <div className="flex items-center gap-1.5 rounded-full border border-aqua-100 bg-aqua-50/80 px-2.5 py-1 text-xs font-semibold text-aqua-900 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100">
              <ThermometerSun className="h-3.5 w-3.5 text-aqua-600 dark:text-aqua-300" />
              <span data-testid="weather-temp">
                {weather.temperatureC !== null ? `${weather.temperatureC}°C` : "—"}
              </span>
              {weather.uvIndex !== null && (
                <span className="hidden text-aqua-700/80 dark:text-aqua-300/80 sm:inline">
                  · UV {weather.uvIndex} {pickLang(lang, weather.uvDescTc, weather.uvDescEn)}
                </span>
              )}
            </div>
          )}

          {warnings.length > 0 && (
            <div
              className="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-200"
              data-testid="weather-warnings"
            >
              <TriangleAlert className="h-3.5 w-3.5" />
              <span className="max-w-[10rem] truncate">
                {warnings.map((w) => pickLang(lang, w.nameTc, w.nameEn)).join("・")}
              </span>
            </div>
          )}

          <span className="hidden items-center gap-1 rounded-full border border-sand-200 bg-sand-50 px-2.5 py-1 font-mono text-xs font-semibold text-sand-600 dark:border-night-600 dark:bg-night-800 dark:text-sand-300 md:inline-flex">
            <Clock className="h-3.5 w-3.5" />
            <span suppressHydrationWarning>{hkNow}</span>
          </span>

          <span
            className={`hidden rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider lg:inline-block ${
              feed.source === "live"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200"
            }`}
            data-testid="source-badge"
          >
            {sourceLabel}
          </span>

          <button
            type="button"
            onClick={() => onLang(lang === "zh-HK" ? "en-US" : "zh-HK")}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-aqua-200 bg-white px-2.5 py-1 text-xs font-bold text-aqua-800 transition hover:-translate-y-px hover:border-aqua-400 hover:shadow-chip active:translate-y-0 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
            aria-label={lang === "zh-HK" ? "Switch to English" : "切換至中文"}
            data-testid="lang-toggle"
          >
            <Languages className="h-4 w-4" />
            {lang === "zh-HK" ? "EN" : "中文"}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1 rounded-full border border-aqua-200 bg-white px-2.5 py-1 text-xs font-bold text-aqua-800 transition hover:-translate-y-px hover:border-aqua-400 hover:shadow-chip active:translate-y-0 dark:border-night-600 dark:bg-night-800 dark:text-aqua-100"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            data-testid="theme-toggle"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
