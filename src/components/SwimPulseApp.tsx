"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ListFilter, MapPinOff, RotateCcw } from "lucide-react";
import Controls, { type FilterKey } from "./Controls";
import DetailCard from "./DetailCard";
import Footer from "./Footer";
import Header from "./Header";
import ItemCard from "./ItemCard";
import MapPanel from "./MapPanel";
import StatsBar from "./StatsBar";
import { DISTRICTS } from "@/lib/swim/constants";
import { dict, pickLang } from "@/lib/swim/i18n";
import { getPoolStatus } from "@/lib/swim/schedule";
import type { Beach, Lang, Pool, PoolStatus, SwimFeed } from "@/lib/swim/types";

const FAV_KEY = "swimpulse-hk:favs:v1";
const THEME_KEY = "swimpulse-hk:theme";
const LANG_KEY = "swimpulse-hk:lang";

interface SwimPulseAppProps {
  feed: SwimFeed;
  serverNow: number;
}

type SwimItem = Pool | Beach;

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function haystack(item: SwimItem, lang: Lang): string {
  const t = dict(lang);
  const kindWords =
    item.kind === "pool"
      ? `公眾泳池 泳池 游泳池 pool swimming pool ${item.heated ? "暖水 暖水池 heated" : ""}`
      : "泳灘 沙灘 beach";
  const gradeWords = item.kind === "beach" && item.grade ? `水質 ${item.grade} grade` : "";
  return [
    item.nameTc,
    item.nameEn,
    item.district,
    item.districtEn,
    item.addressTc,
    item.addressEn,
    kindWords,
    gradeWords,
    t.kindPool,
    t.kindBeach,
  ]
    .join(" ")
    .toLowerCase();
}

const STATE_RANK: Record<string, number> = { open: 0, cleaning: 1, closed: 2, maintenance: 3, lny: 3, offseason: 4 };

/** Default order: pools that are open now first, then beaches with the best water grade. */
function defaultRank(a: SwimItem, b: SwimItem, statuses: Record<string, PoolStatus>): number {
  if (a.kind !== b.kind) return a.kind === "pool" ? -1 : 1;
  if (a.kind === "pool" && b.kind === "pool") {
    return (STATE_RANK[statuses[a.id]?.state ?? "offseason"] ?? 5) - (STATE_RANK[statuses[b.id]?.state ?? "offseason"] ?? 5);
  }
  const ga = (a as Beach).grade ?? 9;
  const gb = (b as Beach).grade ?? 9;
  return ga - gb;
}

export default function SwimPulseApp({ feed, serverNow }: SwimPulseAppProps) {
  const [lang, setLang] = useState<Lang>("zh-HK");
  const [dark, setDark] = useState(false);
  const [nowMs, setNowMs] = useState<number>(serverNow);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [district, setDistrict] = useState("all");
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [nearMe, setNearMe] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const t = dict(lang);

  // ---- client-only state (theme, language, favourites) ----
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      const isDark = savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches);
      setDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);
      const savedLang = localStorage.getItem(LANG_KEY);
      if (savedLang === "en-US" || savedLang === "zh-HK") {
        setLang(savedLang);
        document.documentElement.lang = savedLang === "en-US" ? "en" : "zh-HK";
      }
      const savedFavs = localStorage.getItem(FAV_KEY);
      if (savedFavs) {
        const parsed = JSON.parse(savedFavs);
        if (Array.isArray(parsed)) setFavs(new Set(parsed.filter((x): x is string => typeof x === "string")));
      }
    } catch {
      /* ignore storage errors */
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  const onLang = useCallback((next: Lang) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = next === "en-US" ? "en" : "zh-HK";
  }, []);

  const onToggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem(THEME_KEY, next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const toggleFav = useCallback((id: string) => {
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(next)));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const onNearMe = useCallback(() => {
    if (nearMe) {
      setNearMe(false);
      setGeoMessage(null);
      return;
    }
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoMessage(dict(lang).geoDenied);
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setNearMe(true);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGeoMessage(dict(lang).geoDenied);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  }, [nearMe, lang]);

  // ---- derived data ----
  const statuses = useMemo(() => {
    const map: Record<string, PoolStatus> = {};
    for (const p of feed.pools) map[p.id] = getPoolStatus(p, nowMs);
    return map;
  }, [feed.pools, nowMs]);

  const allItems = useMemo<SwimItem[]>(() => [...feed.pools, ...feed.beaches], [feed.pools, feed.beaches]);

  const distById = useMemo(() => {
    if (!userLoc) return null;
    const m: Record<string, number> = {};
    for (const it of allItems) m[it.id] = haversineKm(userLoc.lat, userLoc.lng, it.lat, it.lng);
    return m;
  }, [allItems, userLoc]);

  const filterCounts = useMemo<Record<FilterKey, number>>(
    () => ({
      all: allItems.length,
      pool: feed.pools.length,
      beach: feed.beaches.length,
      heated: feed.pools.filter((p) => p.heated).length,
      openNow: feed.pools.filter((p) => statuses[p.id]?.state === "open").length,
      grade1: feed.beaches.filter((b) => b.grade === 1).length,
      fav: favs.size,
    }),
    [allItems.length, feed.pools, feed.beaches, statuses, favs],
  );

  const districtCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const it of allItems) m[it.district] = (m[it.district] ?? 0) + 1;
    return m;
  }, [allItems]);

  const filtered = useMemo<SwimItem[]>(() => {
    let arr = allItems;
    if (district !== "all") arr = arr.filter((x) => x.district === district);
    if (filter === "pool") arr = arr.filter((x) => x.kind === "pool");
    else if (filter === "beach") arr = arr.filter((x) => x.kind === "beach");
    else if (filter === "heated") arr = arr.filter((x) => x.kind === "pool" && x.heated);
    else if (filter === "openNow") arr = arr.filter((x) => x.kind === "pool" && statuses[x.id]?.state === "open");
    else if (filter === "grade1") arr = arr.filter((x) => x.kind === "beach" && x.grade === 1);
    else if (filter === "fav") arr = arr.filter((x) => favs.has(x.id));
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length > 0) arr = arr.filter((x) => { const h = haystack(x, lang); return tokens.every((tk) => h.includes(tk)); });
    if (distById && nearMe) {
      arr = [...arr].sort((a, b) => (distById[a.id] ?? 1e9) - (distById[b.id] ?? 1e9));
    } else {
      arr = [...arr].sort((a, b) => defaultRank(a, b, statuses));
    }
    return arr;
  }, [allItems, district, filter, statuses, favs, query, distById, nearMe, lang]);

  const mapPools = useMemo(() => filtered.filter((x): x is Pool => x.kind === "pool"), [filtered]);
  const mapBeaches = useMemo(() => filtered.filter((x): x is Beach => x.kind === "beach"), [filtered]);

  const selected = useMemo<SwimItem | null>(() => allItems.find((x) => x.id === selectedId) ?? null, [allItems, selectedId]);

  const fitKey = `${district}|${filter}|${query.trim()}|${nearMe ? "near" : "far"}`;

  const resetFilters = useCallback(() => {
    setFilter("all");
    setDistrict("all");
    setQuery("");
  }, []);

  return (
    <div id="top" className="min-h-screen">
      <Header feed={feed} nowMs={nowMs} lang={lang} onLang={onLang} dark={dark} onToggleTheme={onToggleTheme} />

      <main className="mx-auto flex max-w-[1500px] flex-col gap-3 px-3 pb-6 pt-3 sm:px-5 sm:pt-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
          <p className="text-[12.5px] font-bold text-aqua-900/85 dark:text-aqua-100/85 sm:text-sm">{t.tagline}</p>
          <span className="ml-auto hidden items-center gap-1 rounded-full bg-sand-100/80 px-2.5 py-1 text-[10.5px] font-bold text-sand-600 dark:bg-night-800 dark:text-sand-300 lg:inline-flex">
            LCSD · EPD · HKO
          </span>
        </div>

        <StatsBar feed={feed} statuses={statuses} lang={lang} nowMs={nowMs} />

        <Controls
          lang={lang}
          query={query}
          onQuery={setQuery}
          filter={filter}
          onFilter={setFilter}
          district={district}
          onDistrict={setDistrict}
          filterCounts={filterCounts}
          districtCounts={districtCounts}
          nearMe={nearMe}
          locating={locating}
          onNearMe={onNearMe}
          geoMessage={geoMessage}
          resultsCount={filtered.length}
          totalCount={allItems.length}
        />

        <div className="grid gap-4 lg:grid-cols-[minmax(330px,390px)_minmax(0,1fr)] xl:grid-cols-[420px_minmax(0,1fr)]">
          <section aria-label={t.listTitle} className="flex min-w-0 flex-col">
            <div className="mb-2 flex items-center gap-2 px-1">
              <ListFilter className="h-4 w-4 text-aqua-600 dark:text-aqua-300" />
              <h2 className="text-sm font-extrabold text-aqua-950 dark:text-aqua-50">{t.listTitle}</h2>
              <span className="rounded-full bg-aqua-100 px-2 py-0.5 font-mono text-[10.5px] font-bold text-aqua-800 dark:bg-night-700 dark:text-aqua-200" data-testid="list-count">
                {filtered.length}
              </span>
              {nearMe && (
                <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {t.nearMeOn}
                </span>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-aqua-200 bg-white/70 px-4 py-10 text-center dark:border-night-600 dark:bg-night-800/60" data-testid="empty-state">
                <MapPinOff className="h-8 w-8 text-aqua-300 dark:text-aqua-500" />
                <p className="text-sm font-extrabold text-aqua-950 dark:text-aqua-50">{t.noResults}</p>
                <p className="text-xs font-medium text-aqua-800/70 dark:text-aqua-200/70">{t.noResultsHint}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-aqua-600 px-3 py-1.5 text-xs font-bold text-white shadow-glow transition hover:brightness-110"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <div className="sp-scroll flex flex-col gap-2 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1 xl:max-h-[700px]" data-testid="card-list">
                {filtered.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    status={item.kind === "pool" ? statuses[item.id] : undefined}
                    lang={lang}
                    nowMs={nowMs}
                    selected={selectedId === item.id}
                    favorite={favs.has(item.id)}
                    distanceKm={distById ? distById[item.id] ?? null : null}
                    onSelect={setSelectedId}
                    onToggleFav={toggleFav}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="relative min-w-0" aria-label="map">
            <MapPanel
              pools={mapPools}
              beaches={mapBeaches}
              statuses={statuses}
              selectedId={selectedId}
              onSelect={setSelectedId}
              userLoc={nearMe ? userLoc : null}
              fitKey={fitKey}
              lang={lang}
            />

            {selected && (
              <DetailCard
                item={selected}
                status={selected.kind === "pool" ? statuses[selected.id] : undefined}
                lang={lang}
                nowMs={nowMs}
                favorite={favs.has(selected.id)}
                distanceKm={distById ? distById[selected.id] ?? null : null}
                onClose={() => setSelectedId(null)}
                onToggleFav={toggleFav}
                className="animate-sheetUp fixed inset-x-0 bottom-0 z-40 max-h-[86vh] rounded-b-none border-x-0 border-b-0 lg:absolute lg:inset-x-auto lg:bottom-3 lg:left-3 lg:z-[600] lg:w-[340px] lg:max-h-[calc(100%-6rem)] lg:rounded-3xl lg:border xl:w-[390px] xl:max-h-[calc(100%-4.5rem)]"
              />
            )}
          </section>
        </div>
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-30 bg-night-950/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setSelectedId(null)}
          aria-hidden="true"
          data-testid="sheet-backdrop"
        />
      )}

      <Footer lang={lang} />

      <p className="sr-only">
        {DISTRICTS.length} districts · {pickLang(lang, "資料來源：康文署、環保署、天文台", "Sources: LCSD, EPD, HKO")}
      </p>
    </div>
  );
}
