"use client";

import { Droplets, Flame, Waves, Umbrella, Activity, Clock3 } from "lucide-react";
import { dict, pickLang } from "@/lib/swim/i18n";
import { formatDateTimeHk, hkParts, hhmm } from "@/lib/swim/schedule";
import type { Lang, PoolStatus, SwimFeed } from "@/lib/swim/types";

interface StatsBarProps {
  feed: SwimFeed;
  statuses: Record<string, PoolStatus>;
  lang: Lang;
  nowMs: number;
}

export default function StatsBar({ feed, statuses, lang, nowMs }: StatsBarProps) {
  const t = dict(lang);
  const openNow = Object.values(statuses).filter((s) => s.state === "open").length;
  const cleaning = Object.values(statuses).filter((s) => s.state === "cleaning").length;
  const updated = feed.weather?.updatedAt ?? feed.generatedAt;
  const hkNow = hhmm(hkParts(nowMs).mins);

  const tiles = [
    {
      icon: Waves,
      label: t.statPools,
      value: feed.counts.pools,
      sub: `${t.statWinterOpen} ${feed.counts.winterOpenPools}`,
      accent: "from-aqua-500 to-aqua-700 text-white",
      testid: "stat-pools",
    },
    {
      icon: Flame,
      label: t.statHeated,
      value: feed.counts.heatedPools,
      sub: pickLang(lang, "設暖水設施", "with heated water"),
      accent: "from-orange-400 to-rose-500 text-white",
      testid: "stat-heated",
    },
    {
      icon: Activity,
      label: t.statOpenNow,
      value: openNow,
      sub: cleaning > 0 ? pickLang(lang, `另有 ${cleaning} 個大清潔中`, `${cleaning} cleansing now`) : pickLang(lang, `香港時間 ${hkNow}`, `HK time ${hkNow}`),
      accent: "from-emerald-500 to-teal-600 text-white",
      testid: "stat-open-now",
    },
    {
      icon: Umbrella,
      label: t.statBeaches,
      value: feed.counts.beaches,
      sub: `${t.statGraded} ${feed.counts.gradedBeaches}`,
      accent: "from-teal-500 to-cyan-700 text-white",
      testid: "stat-beaches",
    },
    {
      icon: Droplets,
      label: t.statGrade1,
      value: feed.counts.grade1Beaches,
      sub: pickLang(lang, `／${feed.counts.gradedBeaches} 個最新評級`, `of ${feed.counts.gradedBeaches} graded`),
      accent: "from-sky-500 to-aqua-700 text-white",
      testid: "stat-grade1",
    },
    {
      icon: Clock3,
      label: t.updated,
      value: "",
      display: formatDateTimeHk(updated, lang),
      sub: feed.poolsRevisedTc ? pickLang(lang, `泳池頁修訂 ${feed.poolsRevisedTc}`, `Pools page revised ${feed.poolsRevisedEn || feed.poolsRevisedTc}`) : t.sourceLive,
      accent: "from-sand-400 to-sand-600 text-white",
      testid: "stat-updated",
    },
  ];

  return (
    <section aria-label="live summary" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" data-testid="stats-bar">
      {tiles.map((tile, i) => {
        const Icon = tile.icon;
        return (
          <div
            key={tile.testid}
            className="sp-stat group relative flex items-center gap-2.5 overflow-hidden rounded-2xl border border-white/70 bg-white/80 p-2.5 shadow-card backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lift dark:border-night-700/70 dark:bg-night-800/75 sm:p-3"
            style={{ animationDelay: `${i * 45}ms` }}
            data-testid={tile.testid}
          >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-chip ${tile.accent} sm:h-10 sm:w-10`}>
              <Icon className="h-5 w-5" strokeWidth={2.3} />
            </span>
            <span className="min-w-0">
              <span className="block text-[10.5px] font-bold uppercase tracking-wider text-aqua-800/70 dark:text-aqua-200/70">
                {tile.label}
              </span>
              <span className="flex items-baseline gap-1">
                {tile.value !== "" && (
                  <span className="font-mono text-xl font-extrabold leading-tight text-aqua-950 dark:text-aqua-50 sm:text-2xl" data-testid={`${tile.testid}-value`}>
                    {tile.value}
                  </span>
                )}
                {tile.display && (
                  <span className="font-mono text-[12.5px] font-extrabold leading-tight text-aqua-950 dark:text-aqua-50 sm:text-sm">
                    {tile.display}
                  </span>
                )}
              </span>
              <span className="block text-[10.5px] font-medium leading-snug text-aqua-800/60 dark:text-aqua-200/60">{tile.sub}</span>
            </span>
          </div>
        );
      })}
    </section>
  );
}
