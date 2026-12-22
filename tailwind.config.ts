import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      lg: "960px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        aqua: {
          50: "#eff9fb",
          100: "#d8f1f5",
          200: "#b3e3ec",
          300: "#7ecfdd",
          400: "#43b3c9",
          500: "#1f96af",
          600: "#157a92",
          700: "#136077",
          800: "#154e61",
          900: "#164150",
          950: "#082935",
        },
        sand: {
          50: "#fdfaf2",
          100: "#fbf4e4",
          200: "#f5e8cb",
          300: "#ecd6a4",
          400: "#e0bd79",
          500: "#d4a356",
          600: "#b9833a",
        },
        night: {
          950: "#07161e",
          900: "#0b1d26",
          850: "#0f2530",
          800: "#132f3c",
          700: "#1a3f50",
          600: "#245465",
          500: "#2f6a7e",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Noto Sans HK",
          "Noto Sans TC",
          "PingFang HK",
          "PingFang TC",
          "Microsoft JhengHei",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "Noto Sans HK",
          "PingFang HK",
          "PingFang TC",
          "Microsoft JhengHei",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 16px 40px -28px rgba(8, 41, 53, 0.45), 0 1px 2px rgba(8, 41, 53, 0.06)",
        lift: "0 24px 52px -26px rgba(8, 41, 53, 0.55)",
        chip: "0 1px 2px rgba(8, 41, 53, 0.12)",
        glow: "0 0 0 1px rgba(31,150,175,0.35), 0 12px 32px -18px rgba(31,150,175,0.7)",
        sand: "0 16px 40px -26px rgba(185, 131, 58, 0.45)",
      },
      keyframes: {
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        sheetUp: {
          "0%": { opacity: "0", transform: "translateY(22px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        popIn: {
          "0%": { opacity: "0", transform: "scale(0.94) translateY(6px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        pulseRing: {
          "0%": { transform: "scale(0.7)", opacity: "0.75" },
          "80%, 100%": { transform: "scale(2.2)", opacity: "0" },
        },
        waveDrift: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        softBob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-3px)" },
        },
      },
      animation: {
        riseIn: "riseIn 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
        fadeIn: "fadeIn 280ms ease-out both",
        sheetUp: "sheetUp 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
        popIn: "popIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both",
        pulseRing: "pulseRing 1.8s cubic-bezier(0.22, 1, 0.36, 1) infinite",
        waveDrift: "waveDrift 18s linear infinite",
        softBob: "softBob 3.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
