import type { Config } from "tailwindcss";

import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        // Ilmpulse Stitch palette — matches class names used in the design mockups.
        "on-primary": "#003824",
        "primary-container": "#10B981",
        "on-primary-container": "#002113",
        "on-secondary": "#002E6A",
        "secondary-container": "#0566D9",
        "on-secondary-container": "#EDF0FF",
        tertiary: "#D0BCFF",
        "on-tertiary": "#23005C",
        "tertiary-container": "#6D3BD7",
        "on-tertiary-container": "#F6EDFF",
        error: "#FFB4AB",
        "on-error": "#690005",
        surface: "#0E131C",
        "surface-dim": "#090E17",
        "surface-bright": "#343943",
        "surface-container-lowest": "#090E17",
        "surface-container-low": "#171C25",
        "surface-container": "#1B2029",
        "surface-container-high": "#252A34",
        "surface-container-highest": "#30353F",
        "on-surface": "#DEE2EF",
        "surface-variant": "#2C303A",
        "on-surface-variant": "#BBCABF",
        outline: "#86948A",
        "outline-variant": "#2A3342",
        "inverse-surface": "#DEE2EF",
        "inverse-on-surface": "#171C25",
        "inverse-primary": "#006C49",
      },
      borderRadius: {
        // Stitch scale: sm 4px, default 8px, md 12px, lg 16px, xl 20px.
        DEFAULT: "8px",
        sm: "4px",
        md: "12px",
        lg: "var(--radius)", // 8px via --radius; shadcn uses lg for cards
        xl: "20px",
      },
      fontFamily: {
        display: ["var(--font-space-grotesk)", "sans-serif"],
        body: ["var(--font-instrument-sans)", "sans-serif"],
        sans: ["var(--font-instrument-sans)", "sans-serif"],
        mono: ["var(--font-spline-sans-mono)", "monospace"],
      },
    },
  },
  plugins: [animate],
} satisfies Config;
