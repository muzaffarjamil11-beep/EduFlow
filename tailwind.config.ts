import type { Config } from 'tailwindcss';

const shades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
/** Brand scales come from CSS variables so a school can change its colour at runtime. */
const scale = (p: string, list = shades) =>
  Object.fromEntries(list.map((k) => [k, `rgb(var(--${p}-${k}) / <alpha-value>)`]));

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: scale('n'),
        indigo: scale('p'),
        violet: scale('s'),
        emerald: scale('e', [200, 300, 400]),
        amber: scale('a', [200, 300, 400]),
        rose: scale('r', [200, 300, 400]),
        sky: scale('k', [200, 300, 400]),
      },
    },
  },
};

export default config;
