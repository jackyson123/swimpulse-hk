import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://swimpulse-hk.vercel.app"),
  title: "香港泳池・泳灘實況通｜SwimPulse HK",
  description:
    "康文署 46 個公眾游泳池冬季暖水池、三節開放時段、每周大清潔避坑（香港時間即時計算），加埋 42 個憲報公布泳灘嘅環保署水質 1–4 級實況、天氣警告同互動地圖。",
  applicationName: "SwimPulse HK",
  authors: [{ name: "Jacky", url: "https://jackyson.great-site.net/" }],
  keywords: [
    "香港泳池",
    "公眾游泳池",
    "暖水泳池",
    "冬季泳池",
    "泳灘水質",
    "康文署",
    "LCSD",
    "環保署",
    "泳灘等級",
    "香港泳灘",
    "公眾泳池開放時間",
    "大清潔",
    "Hong Kong swimming pool",
    "Hong Kong beach water quality",
    "SwimPulse HK",
  ],
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  openGraph: {
    title: "香港泳池・泳灘實況通｜SwimPulse HK",
    description:
      "46 個康文署公眾泳池冬季暖水／三節時段／大清潔避坑，42 個泳灘環保署水質 1–4 級實況地圖，香港時間即時計算。",
    type: "website",
    locale: "zh_HK",
    siteName: "SwimPulse HK",
  },
  twitter: {
    card: "summary_large_image",
    title: "香港泳池・泳灘實況通｜SwimPulse HK",
    description: "公眾泳池冬季暖水、三節開放時段、大清潔避坑＋泳灘水質 1–4 級實況地圖。",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#eff9fb",
  width: "device-width",
  initialScale: 1,
};

const themeInitScript = `try{var t=localStorage.getItem('swimpulse-hk:theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark');var l=localStorage.getItem('swimpulse-hk:lang');if(l==='en-US')document.documentElement.lang='en';}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-HK" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased text-aqua-950 dark:text-aqua-50">{children}</body>
    </html>
  );
}
