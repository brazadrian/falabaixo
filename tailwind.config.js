/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./overlay.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0E1116",
        surface: "#161B22",
        border: "#262C36",
        text: "#E6EDF3",
        muted: "#8B949E",
        ok: "#3FB950",
        warn: "#D29922",
        danger: "#F85149",
      },
    },
  },
  plugins: [],
};
