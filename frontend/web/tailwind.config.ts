import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        'gn-black': '#FFFFFF',
        'gn-surface': '#F8FAFC',
        'gn-surface-light': '#F1F5F9',
        'gn-border': '#E2E8F0',
        'gn-border-light': '#CBD5E1',
        'gn-maroon': '#B91C1C',
        'gn-maroon-dark': '#7F1D1D',
        'gn-gold': '#B45309',
        'gn-ivory': '#0F172A',
        'gn-muted': '#64748B',
      },
      fontFamily: {
        heading: ['var(--font-barlow-condensed)', 'sans-serif'],
        accent: ['var(--font-allura)', 'cursive'],
        sans: ['var(--font-manrope)', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0px',
        none: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        full: '0px',
      },
    },
  },
  plugins: [],
};

export default config;
