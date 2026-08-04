/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        helm: {
          bg: "#170A28",
          surface: "#241338",
          surface2: "#2E1A47",
          border: "#3A2456",
          gold: "#FFC72C",
          goldDim: "#C99A1E",
          violet: "#9B7FD4",
          violetDim: "#6B4F9E",
          text: "#F4F0FA",
          muted: "#A897C7",
          win: "#3ED9A8",
          loss: "#E85D75",
        },
      },
      fontFamily: {
        display: ["Anton", "sans-serif"],
        body: ["InterVariable", "Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
