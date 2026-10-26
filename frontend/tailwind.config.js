/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Public-safety analytics palette: deep navy + amber accent
        navy: { 900: "#0b1220", 800: "#111a2e", 700: "#182541" },
        amber: { 500: "#f59e0b", 400: "#fbbf24" },
        risk: { low: "#22c55e", medium: "#f59e0b", high: "#ef4444" },
      },
    },
  },
  plugins: [],
};
