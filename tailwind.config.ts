import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#f3f0e8",
        card: "#fffcf8",
        ink: "#1b2433",
        muted: "#5c6b7e",
        line: "#e4ddd0",
        navy: "#17233a",
        amber: {
          DEFAULT: "#e08a1e",
          soft: "#f8ead6",
        },
        teal: {
          DEFAULT: "#1f7a64",
          soft: "#e4f3ee",
        },
        rose: {
          DEFAULT: "#a33b32",
          soft: "#f8e6e2",
        },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,255,255,0.85) inset, 0 12px 32px rgba(23,35,58,0.05)",
      },
      borderRadius: {
        card: "18px",
      },
    },
  },
  plugins: [],
};

export default config;
