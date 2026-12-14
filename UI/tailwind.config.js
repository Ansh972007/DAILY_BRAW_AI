/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050507',
        surface: '#0D0E12',
        roast: '#16110E',
        crimson: '#DF020B',
        crema: '#E6B84D',
      },
      fontFamily: {
        condensed: ['"Anton"', 'sans-serif'],
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        script: ['"Caveat"', 'cursive'],
      },
    },
  },
  plugins: [],
};
