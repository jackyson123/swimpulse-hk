"use client";

import dynamic from "next/dynamic";
import { Map as MapIcon, Waves, Umbrella, Flame } from "lucide-react";
import { dict, pickLang } from "@/lib/swim/i18n";
import { GRADE_META } from "@/lib/swim/constants";
import type { Beach, Lang, Pool, PoolStatus } from "@/lib/swim/types";

const SwimMap = dynamic(() => import("./SwimMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-aqua-100/60 text-xs font-bold text-aqua-700 dark:bg-night-800 dark:text-aqua-200">
      …
    </div>
  ),
});

export interface MapPanelProps {
  pools: Pool[];
  beaches: Beach[];
  statuses: Record<string, PoolStatus>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLoc: { lat: number; lng: number } | null;
  fitKey: string;
  lang: Lang;
}

export default function MapPanel(props: MapPanelProps) {
  const t = dict(props.lang);
  const { lang } = props;
  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-white/70 bg-aqua-100/40 shadow-card dark:border-night-700/70 dark:bg-night-800/70">
      <div className="h-[300px] w-full sm:h-[380px] lg:h-[640px] xl:h-[700px]">
        <SwimMap {...props} />
      </div>

      <div
        className="pointer-events-none absolute left-2.5 top-2.5 z-[500] max-w-[calc(100%-1.25rem)] rounded-2xl border border-white/80 bg-white/90 px-2.5 py-2 text-[10.5px] font-bold text-aqua-900 shadow-card backdrop-blur-sm dark:border-night-600 dark:bg-night-900/85 dark:text-aqua-100 sm:left-3 sm:top-3"
        data-testid="map-legend"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="flex items-center gap-1">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-aqua-600 text-white">
              <Waves className="h-2.5 w-2.5" />
            </span>
            {t.legendPool}
          </span>
          <span className="flex items-center gap-1">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
              <Flame className="h-2.5 w-2.5" />
            </span>
            {t.legendHeated}
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-white">
              <Umbrella className="h-2.5 w-2.5" />
            </span>
            {t.legendBeachGrade}:
          </span>
          <span className="flex items-center gap-1">
            {([1, 2, 3, 4] as const).map((g) => (
              <span key={g} className="flex items-center gap-0.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GRADE_META[g].color }} />
                <span>{pickLang(lang, GRADE_META[g].shortTc, `G${g}`)}</span>
              </span>
            ))}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "#3f8f8c" }} />
            {t.legendUngraded}
          </span>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-2 right-2.5 z-[500] flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-bold text-aqua-700 shadow-chip backdrop-blur-sm dark:bg-night-900/80 dark:text-aqua-200">
        <MapIcon className="h-3 w-3" />
        {props.pools.length + props.beaches.length} {t.results}
      </div>
    </div>
  );
}
