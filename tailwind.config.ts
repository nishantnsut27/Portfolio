import type { Config } from 'tailwindcss';

// Only Tailwind's reset is used. The design lives in src/index.css.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
} satisfies Config;
