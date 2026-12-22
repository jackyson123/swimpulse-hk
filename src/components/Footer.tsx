"use client";

import { Waves } from "lucide-react";
import { SOURCES } from "@/lib/swim/constants";
import { dict, pickLang } from "@/lib/swim/i18n";
import type { Lang } from "@/lib/swim/types";

export default function Footer({ lang }: { lang: Lang }) {
  const t = dict(lang);
  return (
    <footer className="mt-4 border-t border-aqua-100/80 bg-white/60 py-5 backdrop-blur-sm dark:border-night-700/70 dark:bg-night-900/60">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-4 text-[11.5px] leading-relaxed text-aqua-800/75 dark:text-aqua-200/70 sm:px-5">
        <div className="flex items-center gap-2 font-extrabold text-aqua-900 dark:text-aqua-100">
          <Waves className="h-4 w-4 text-aqua-600 dark:text-aqua-300" />
          {t.brandTitle} · {t.brandSub}
        </div>
        <p>{t.footerNote}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
          <a href="https://www.lcsd.gov.hk/clpss/tc/webApp/Swimming.do" target="_blank" rel="noreferrer noopener" className="underline decoration-aqua-300 underline-offset-2 hover:text-aqua-950 dark:hover:text-aqua-50">
            LCSD 公眾游泳池資料
          </a>
          <a href={SOURCES.beachRssTc} target="_blank" rel="noreferrer noopener" className="underline decoration-aqua-300 underline-offset-2 hover:text-aqua-950 dark:hover:text-aqua-50">
            EPD 泳灘水質 RSS
          </a>
          <a href="https://www.hko.gov.hk/tc/index.html" target="_blank" rel="noreferrer noopener" className="underline decoration-aqua-300 underline-offset-2 hover:text-aqua-950 dark:hover:text-aqua-50">
            香港天文台
          </a>
        </p>
        <p className="text-[10.5px] text-aqua-700/60 dark:text-aqua-300/50">
          {t.footerBuilt} · {pickLang(lang, "MIT License · 資料來源均為香港政府公開資料", "MIT License · Built on Hong Kong Government open data")}
        </p>
      </div>
    </footer>
  );
}
