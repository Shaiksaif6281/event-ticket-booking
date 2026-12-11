/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#14213D", soft: "#3A4763", mute: "#6B7590" },
        paper: { DEFAULT: "#F3F5F9", deep: "#E4E8F0" },
        marigold: { DEFAULT: "#F2A541", deep: "#D98A1F", pale: "#FCEBD0" },
        teal: { DEFAULT: "#1F7A72", pale: "#D6EDEA" },
        rose: { DEFAULT: "#C2414B", pale: "#F6DADC" },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
        sans: ["Figtree Variable", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
