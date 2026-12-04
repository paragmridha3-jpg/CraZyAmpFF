import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        void: "#05060b",
        ink: "#080a14",
        navy: "#0b1020",
        panel: "#0e1424",
        purple: {
          950: "#120a2a",
          900: "#1b1038",
        },
        neon: {
          cyan: "#22e3ff",
          blue: "#3b7bff",
          violet: "#a855f7",
          pink: "#ff4d9d",
          lime: "#a3ff12",
        },
        bdt: "#ffc83d",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(34,227,255,.25), 0 0 28px -6px rgba(34,227,255,.55)",
        "glow-violet": "0 0 0 1px rgba(168,85,247,.3), 0 0 34px -6px rgba(168,85,247,.6)",
        card: "0 24px 60px -30px rgba(0,0,0,.9)",
      },
      backgroundImage: {
        "grid-fade":
          "linear-gradient(to bottom, rgba(5,6,11,0) 0%, rgba(5,6,11,.75) 60%, #05060b 100%)",
      },
      keyframes: {
        floaty: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-14px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        pulseRing: {
          "0%": { transform: "scale(.85)", opacity: ".7" },
          "70%": { transform: "scale(1.35)", opacity: "0" },
          "100%": { opacity: "0" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        spinSlow: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        floaty: "floaty 6s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
        pulseRing: "pulseRing 2.4s cubic-bezier(.2,.8,.3,1) infinite",
        marquee: "marquee 28s linear infinite",
        spinSlow: "spinSlow 22s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
