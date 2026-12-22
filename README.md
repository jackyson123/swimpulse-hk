# 香港泳池・泳灘實況通 ｜ SwimPulse HK

**全港 46 個康文署公眾泳池 ＋ 42 個憲報公布泳灘嘅冬季實況地圖**：冬季暖水設施、三節開放時段、每周大清潔避坑（香港時間即時計算現正開放／大清潔中／下一節仲有幾耐）、環保署泳灘水質 1–4 級、香港天文台氣溫／紫外線／警告信號、18 區跳轉、GPS 附近最近、Leaflet 互動地圖、收藏、繁中／English、淺色／深色模式。

Live: **https://swimpulse-hk.vercel.app**

> An interactive Hong Kong swimming-pool & beach live map built on official open data: LCSD public pool winter timetables & heated-water facilities (parsed straight from the LCSD pool detail pages), EPD beach water quality grades 1–4 (RSS), and HKO live temperature / UV / warnings. Live “open now / cleansing / next session” status is computed in Hong Kong time, including the public-holiday cleansing-day shift and Lunar New Year closure.

![SwimPulse HK desktop](docs/swimpulse-hk-desktop.png)

| Mobile 390×844 | Tablet 980×1400 |
| --- | --- |
| ![SwimPulse HK mobile](docs/swimpulse-hk-mobile.png) | ![SwimPulse HK tablet](docs/swimpulse-hk-tablet.png) |

---

## 功能 Features

### 1. 一鍵篩選 ＋ 18 區跳轉 ＋ 搜尋 ＋ 附近最近
- **篩選 pills**：`全部 (88)`、`公眾泳池 (46)`、`泳灘 (42)`、`冬季暖水池 (30)`、`現正開放`（按香港時間即時計）、`水質良好（一級）`、`收藏`。
- **18 區跳轉**：18 區 chips 顯示每區數量，揀選後清單同地圖即時同步，地圖自動 `fitBounds` 飛去嗰區。
- **關鍵字搜尋**：多字詞 AND 搜尋中／英文名、地址、地區、類型（例如「沙田 暖水」、「灣仔 泳灘」）。
- **附近最近（GPS）**：瀏覽器定位後以 Haversine 距離排序、顯示距離（m／km）同地圖藍點；再撳一次取消；被拒定位會友善提示。
- **收藏**：`localStorage` (`swimpulse-hk:favs:v1`) 記住，重載後保留，可用「收藏」pill 只看收藏。

### 2. 泳池三節時段＋大清潔避坑（香港時間 UTC+8）
- 直接解析康文署 **公眾游泳池資料頁**（中／英文版，46 個泳池）嘅「冬季開放時間表」：逐個月份 cell（11 月至 5 月）對應節數同維修狀態，再配合每池嘅「每周大清潔行動」同日曆規則即時計狀態：
  - **現正開放**：喺今日有效開放區間內 → 顯示「第 N 節 · 至 HH:MM · 仲有 X 小時 Y 分」。
  - **大清潔中**：大清潔日 10:00 至第二節完結期間（例：06:30–12:00／13:00–17:00／18:00–22:00 嘅泳池，10:00–17:00 關閉）→ 顯示「大清潔至 17:00」同第三節重開時間。
  - **已關閉**：兩節之間 → 顯示「下一節 今日 13:00」或「明日 06:30」同倒數。
  - **維修暫停**：整池維修（例：灣仔 1/12–20/1、觀塘 2/1–21/2、維多利亞公園 13/2–14/4）→ 自動掃描未來日子找出重開日期時間。
  - **農曆年初一至初三**：全部公眾泳池休館（康文署註 4）。
  - **公眾假期改期大清潔**：跟康文署括號指示（例：逢星期三（星期四 ※）→ 星期三係公眾假期就改星期四）；已內置 2026–2028 香港公眾假期表。
  - **單節泳池特例**：灣仔游泳池（上午 7 時至晚上 10 時）大清潔窗口用佢括號嘅 10:00–16:00。
  - **按星期分開嘅時間表**：梅窩游泳池 4–5 月「星期一、二、三和日／星期四及六／星期五」逐日解析。
- 詳情卡顯示今日每節 timeline（現正、已過、大清潔窗口）、每周大清潔日＋假期改期規則、整個冬季時間表（每月時段或「維修」＋設施維修備註）、每年維修工程原文、以及康文署「暫停開放公告」列表（例如維多利亞公園多用途池 12/23、12/28、12/30 訓練暫停）。

### 3. 泳灘水質 1–4 級實況
- **環保署泳灘水質 RSS**（TC＋EN）解析：泳灘名、等級（良好 1／一般 2／欠佳 3／極差 4）、公布時間（RSS pubDate）、評級報告連結（EPD grading report）。
- **顏色分級**：一級綠、二級琥珀、三級橙、四級紅，清單、地圖標記、詳情卡一致。
- 詳情卡有環保署大雨後三天忠告、一級水質大腸桿菌說明、公布時間；未評級泳灘如實標示「冬季未評級」並解釋（冬季非泳季，環保署只公布全年開放嘅 6 個泳灘：更生灣、清水灣第二灣、深水灣、黃金、麗都灣、銀線灣）。
- **冇造假數字**：唔會捏造容量、入場人數或水溫；所有數字均來自官方來源。

### 4. 香港天文台即時天氣
- `/api/swim` 同時抓 HKO `rhrread`（香港天文台氣溫、京士柏紫外線指數）＋ `warnsum`（有效警告信號，例如寒冷天氣警告、雷暴警告）中英文版本。
- Header 顯示氣溫／UV／警告 pill；詳情頁註明雷暴警告下室外泳池設施暫停開放。

### 5. Leaflet 互動地圖
- `next/dynamic` `ssr: false`，OSM 底圖（免 API key），深色模式用 CSS filter 反相。
- **獨立標記**：公眾泳池（水藍，冬季暖水用橙）、泳灘（按水質等級綠／琥珀／橙／紅；未評級用青綠）。
- 點擊標記或清單卡 → 飛去該點並打開詳情卡（桌面：地圖左下浮卡；手機：底部 bottom sheet，可按 Esc 或點背景關閉）。
- 詳情卡有 **Google Maps 步行導航**、公共交通導航、康文署資料頁、電話（`tel:`）、收藏。
- 地圖圖例、結果數、使用者位置藍點。

### 6. 質感與細節
- Aqua-blue ＋ warm sand 配色、海浪紋 header、玻璃感卡片、柔和陰影。
- 動效依 `custom-skills/motion-design-skill` 原則：entrance 240–420ms `cubic-bezier(0.22,1,0.36,1)`、sheetUp／popIn／pulseRing（現正開放脈動點、選中標記光環）；全部尊重 `prefers-reduced-motion`；只動 transform／opacity，唔拖慢手機載入（First Load JS ≈128 kB）。
- **左上角中文名**：「香港泳池・泳灘實況通」＋ `SwimPulse HK` 副標題＋資料狀態徽章（即時資料／暫存快照）。
- **繁體中文／English** 一撳切換（介面、狀態、備註、泳池設施、公告全部雙語，`localStorage` 記住）。
- **淺色／深色模式** 一撳切換（首次載入前已套用避免閃白）。
- 零 `toLocaleString` / `localeCompare`／`Intl` 格式化 → 伺服器與客戶端 hydration 一致；三個視口零橫向滾動。

---

## 官方資料來源 Data sources

| 資料 | 來源 | 用法 |
| --- | --- | --- |
| 公眾泳池冬季時間表、每周大清潔、設施、暖水標記（`^`）、維修、暫停公告 | `https://www.lcsd.gov.hk/clpss/tc/webApp/Swimming.do` ＋ `/en/` | 逐個 panel 解析 HTML（46 個泳池） |
| 泳池座標、地區 | LCSD 設施開放數據 `https://www.lcsd.gov.hk/datagovhk/facility/facility-swimming-pools.json` | GeoJSON（45 個；2022 版本） |
| 泳灘座標、地址 | LCSD 設施開放數據 `https://www.lcsd.gov.hk/datagovhk/facility/facility-beaches.json` | GeoJSON（42 個） |
| 泳灘水質 1–4 級 | EPD `https://cd.epic.epd.gov.hk/beachpsi/tc/beach2.rss` ＋ `/en/` | RSS item 標題／pubDate／報告連結 |
| 氣溫、紫外線 | HKO `rhrread`（tc／en） | 香港天文台站、京士柏 UV |
| 警告信號 | HKO `warnsum`（tc／en） | 有效警告列表 |

**備註**
- **天秀路游泳池**（2024-08-28 啟用）未包含喺 LCSD 2022 年 GeoJSON 快照，所以用官方 LCSD CSDI 開放數據紀錄嘅座標（22.46710912, 114.00266412；元朗區）補上，仲可以喺 46 個 pool 見到佢（冬季暖水：室內訓練池、按摩池）。
- 冬季（非泳季）環保署只公布 6 個全年開放泳灘嘅水質等級；其餘 36 個泳灘會顯示「冬季未評級」，唔會估。
- 每周大清潔公眾假期改期使用政府 `gov.hk` 2026／2027 年公眾假期表（2028 亦已預載）。
- 「評級公布」時間係 EPD RSS 公布時間（每周公布，基於最近五次水樣本）；畫面上標示為「評級公布」而唔係採樣日期。

---

## 系統設計 Architecture

```
src/
  app/
    page.tsx               server component (ISR 3600s) → passes feed + serverNow
    layout.tsx             metadata, theme/lang init script
    api/swim/route.ts      GET /api/swim — revalidate = 3600, force-static
  components/              Header, StatsBar, Controls, ItemCard, MapPanel,
                           SwimMap (react-leaflet), DetailCard, Footer, SwimPulseApp
  lib/swim/
    constants.ts           sources, 18 districts, HK public holidays, LNY closures, grade meta
    types.ts               Pool / Beach / Weather / SwimFeed / PoolStatus types
    parse.ts               LCSD HTML + GeoJSON + EPD RSS + HKO parsers
    schedule.ts            HK-time session parsing & status engine (pure functions)
    live.ts                live fetch + assembly + counts
    feed.ts                in-memory last-good cache + bundled snapshot.json fallback
    ui.ts                  status labels/tones, opening labels, notice freshness
    i18n.ts                zh-HK / en-US dictionary
    snapshot.json          bundled fallback snapshot (generated by scripts/build-snapshot.ts)
scripts/
  build-snapshot.ts        npm run snapshot — refresh snapshot.json from live sources
  shoot.mjs                local 3-viewport check + screenshots
  shoot-live.mjs           live (Vercel) 3-viewport check + screenshots
tests/swim.test.ts         Vitest unit tests (parsers + schedule engine)
e2e/smoke.spec.ts          Playwright E2E across 1440×900, 980×1400, 390×844
```

- **快取/後備**：`/api/swim` 同首頁都係 ISR 每小時 revalidate。上游有任何核心來源失敗 → 用 module 記憶體 last-good，再唔得就用 bundled `snapshot.json`（source 標示 `live` / `cached` / `snapshot`），UI 唔會爛。
- `vercel.json` 設定 `regions: ["hkg1"]` 同 API function region `hkg1`。

---

## 開發指令 Development

```bash
npm install
npm run dev            # http://localhost:3000
npm run snapshot       # refresh src/lib/swim/snapshot.json from live sources
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm test               # Vitest (20 tests)
npm run build          # next build
npm run test:e2e       # Playwright (12 tests × 3 viewports)
node scripts/shoot-live.mjs   # live verification on the deployed URL
```

### 測試覆蓋 Test coverage
- **Vitest 20 tests**：中文時段字串解析（上午6時30分至中午12時、下午1時至5時、晚上7時至9時30分、單節泳池等）、維修／暫停節數、按星期拆段時間表（梅窩）、EPD RSS 中英文解析、快照資料數量（46／30／30／42／6／4）、天秀路座標、大清潔窗口（10:00–第二節完結）、公眾假期改期（清明→星期二、聖誕→星期二）、灣仔 12 月維修＋重開日、農曆新年休館、觀塘維修、下一個開放日掃描（包玉剛 1/4 06:30）等。
- **Playwright 12 tests**：header／stats／88 卡＋88 pins 零错误、篩選 pills、18 區跳轉、搜尋＋空結果、詳情卡（狀態、每週大清潔、冬季時間表、導航／官方連結）、收藏持久化、泳灘 Grade 1 詳情、語言／主題切換持久化、三視口零橫向滾動。

### 已知限制 Known limitations
- 「暫停開放公告」只係康文署當時網頁載列嘅今日及未來 29 日公告；臨時突發閉館（新聞公報）唔包括在內。
- 泳池場地設施的臨時局部暫停（泳線租用等）以原文顯示；狀態計算是以整池時間表為單位。
- 泳灘冇官方開放時間／救生員當值數據，所以「現正開放」只適用於公眾泳池；泳灘顯示水質等級。
- 地圖座標跟 LCSD GeoJSON；天秀路用 CSDI 紀錄座標。
- OSM 底圖免費使用，請勿高頻抓取。

## License

MIT © 2026 Jacky
