import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope"', 'Arial', 'sans-serif']
      },
      colors: {
        background: '#f2f1eb',
        foreground: '#1d2828',
        accent: '#ae3827',
        surface: '#e8e9e0',
        surfaceMuted: '#dfe2d6',
        border: '#d2d5ca'
      },
      dropShadow: {
        glow: '0 0 1.5rem rgba(56, 189, 248, 0.45)'
      },
      animation: {
        spotlight: "spotlight 2s ease .75s 1 forwards",
      },
      keyframes: {
        spotlight: {
          "0%": {
            opacity: "0",
            transform: "translate(-72%, -62%) scale(0.5)",
          },
          "100%": {
            opacity: "1",
            transform: "translate(-50%,-40%) scale(1)",
          },
        },
      },
    }
  },
  plugins: []
};

export default config;
