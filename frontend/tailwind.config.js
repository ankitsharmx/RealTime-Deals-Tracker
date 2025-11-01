// D:\Cozzydeal\frontend\tailwind.config.js

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    // This path is crucial: it tells Tailwind where to find your utility classes
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}