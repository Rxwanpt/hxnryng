import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Be Vietnam Pro"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        brand: {
          DEFAULT: "#1E2B7B",
          hover: "#16205E",
          soft: "#EEF1FA",
          "soft-hover": "#E2E8F8",
          border: "#C7D1F0",
        },
        primary: {
          DEFAULT: "#1E2B7B",
          hover: "#16205E",
          soft: "#EEF1FA",
        },
        surface: {
          DEFAULT: "#F5F7FB",
          subtle: "#F8FAFC",
          muted: "#F1F5F9",
        },
        ink: {
          DEFAULT: "#0F172A",
          secondary: "#334155",
          muted: "#475569",
          subtle: "#64748B",
          faint: "#94A3B8",
        },
        line: {
          DEFAULT: "#E2E8F0",
          strong: "#CBD5E1",
        },
      },
      fontSize: {
        "2xs": ["11px", { lineHeight: "1.4" }],
        badge: ["11.5px", { lineHeight: "1.4" }],
        caption: ["12.5px", { lineHeight: "1.45" }],
        "body-sm": ["13px", { lineHeight: "1.5" }],
        body: ["13.5px", { lineHeight: "1.5" }],
        subhead: ["15px", { lineHeight: "1.4" }],
        title: ["22px", { lineHeight: "1.28" }],
        kpi: ["25px", { lineHeight: "1.2" }],
      },
      height: {
        control: "42px",
        header: "58px",
        "chart-sm": "244px",
        "chart-md": "248px",
        "chart-lg": "310px",
      },
      width: {
        indicator: "3px",
        "sidebar-collapsed": "68px",
        sidebar: "240px",
        "drawer-sm": "340px",
        "drawer-md": "540px",
      },
      maxWidth: {
        "cell-trunc": "145px",
        "modal-sm": "390px",
        login: "410px",
        drawer: "680px",
        "content-narrow": "1400px",
        content: "1440px",
        "content-wide": "1600px",
      },
      maxHeight: {
        modal: "75vh",
        "modal-lg": "90vh",
      },
      boxShadow: {
        brand: "0 4px 12px -2px rgba(30, 43, 123, 0.32)",
        "brand-sm": "0 2px 6px rgba(30, 43, 123, 0.22)",
        "login-card": "0 18px 40px -16px rgba(30, 43, 123, 0.18)",
      },
      boxShadowColor: {
        brand: "rgba(30, 43, 123, 0.32)",
      },
      borderWidth: {
        "3": "3px",
      },
      backdropBlur: {
        xs: "2px",
      },
      transitionProperty: {
        width: "width",
      },
    },
  },
  plugins: [],
};

export default config;
