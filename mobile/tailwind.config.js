/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#ea580c",
          pressed: "#c2410c",
          soft: "#fff7ed",
          border: "#ffedd5",
        },
        ink: {
          DEFAULT: "#0f172a",
          muted: "#475569",
        },
        surface: {
          bg: "#f3f4f8",
          card: "#ffffff",
          border: "#e2e8f0",
        },
        danger: {
          DEFAULT: "#dc2626",
          soft: "#fef2f2",
          border: "#fecaca",
        },
        success: {
          DEFAULT: "#16a34a",
          soft: "#dcfce7",
          border: "#bbf7d0",
        },
      },
    },
  },
  plugins: [],
};
