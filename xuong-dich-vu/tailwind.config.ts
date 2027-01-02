import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1440px",
      },
    },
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
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        brand: {
          DEFAULT: "#1E2B7B",
          hover: "#16205E",
          soft: "#EEF1FA",
          "soft-end": "#F5F7FD",
          "soft-alt": "#EEF4F8",
          "soft-alt-hover": "#E4EEF5",
          border: "#C7D1F0",
        },
        surface: {
          DEFAULT: "#F5F7FB",
          subtle: "#F8FAFC",
          muted: "#F1F5F9",
          "row-hover": "#F3F8FB",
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
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontSize: {
        "3xs": ["10px", { lineHeight: "1.35" }],
        "2xs": ["11px", { lineHeight: "1.4" }],
        badge: ["11.5px", { lineHeight: "1.4" }],
        caption: ["12.5px", { lineHeight: "1.45" }],
        "body-sm": ["13px", { lineHeight: "1.5" }],
        body: ["13.5px", { lineHeight: "1.5" }],
        subhead: ["15px", { lineHeight: "1.4" }],
        "kpi-lg": ["26px", { lineHeight: "1.2" }],
      },
      height: {
        control: "42px",
        header: "58px",
        "bottom-nav": "60px",
      },
      minHeight: {
        "panel-sm": "260px",
        panel: "280px",
        "panel-md": "300px",
        "panel-lg": "360px",
      },
      minWidth: {
        "col-sm": "160px",
        "col-md": "180px",
        "col-lg": "220px",
        "col-xl": "240px",
      },
      width: {
        indicator: "3px",
        "sidebar-collapsed": "68px",
        sidebar: "240px",
      },
      maxWidth: {
        "modal-sm": "390px",
        login: "410px",
        shell: "1380px",
      },
      boxShadow: {
        brand: "0 4px 12px -2px rgba(30, 43, 123, 0.32)",
        "brand-sm": "0 2px 6px rgba(30, 43, 123, 0.22)",
        "brand-nav": "0 1px 2px rgba(30, 43, 123, 0.08)",
        "login-card": "0 18px 40px -16px rgba(30, 43, 123, 0.18)",
        field: "0 1px 2px rgba(15, 23, 42, 0.025)",
        "card-soft": "0 1px 2px rgba(15, 23, 42, 0.03)",
        "sticky-col": "2px 0 4px -2px rgba(15, 23, 42, 0.08)",
      },
      boxShadowColor: {
        brand: "rgba(30, 43, 123, 0.32)",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
