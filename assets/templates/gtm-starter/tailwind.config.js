const path = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    path.resolve(__dirname, 'index.html'),
    path.resolve(__dirname, 'src/**/*.{vue,js,ts,jsx,tsx}'),
    path.resolve(__dirname, 'packages/web/index.html'),
    path.resolve(__dirname, 'packages/web/src/**/*.{vue,js,ts,jsx,tsx}'),
    path.resolve(__dirname, 'packages/shared/src/**/*.{vue,js,ts,jsx,tsx}'),
  ],
  theme: {
    extend: {
      animation: {
        blink: 'blink 1.2s infinite steps(1, start)',
      },
      keyframes: {
        blink: {
          '0%, 100%': { 'background-color': 'currentColor' },
          '50%': { 'background-color': 'transparent' },
        },
      },
    },
  },
  plugins: [],
}
