import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--bg-canvas)",
        surface: "var(--bg-surface)",
        subtle: "var(--bg-subtle)",
        // Okabe-Ito palette + semantic neutrals
        ink: {
          DEFAULT: "var(--text-primary)",
          muted: "var(--text-muted)",
          grid: "var(--border-subtle)",
          soft: "var(--bg-subtle)",
        },
        accent: {
          blue: "#0072B2",
          orange: "#E69F00",
        },
        state: {
          stable: "#56B4E9",
          watch: "#E69F00",
          critical: "#D55E00",
          insufficient: "#94A3B8",
        },
        equity: {
          fast: "#0072B2",
          slow: "#D55E00",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      fontSize: {
        kpi: ["28px", { lineHeight: "1.1", fontWeight: "700" }],
        "kpi-label": ["12px", { lineHeight: "1.2" }],
      },
      maxWidth: {
        canvas: "1440px",
      },
    },
  },
  plugins: [],
};

export default config;
