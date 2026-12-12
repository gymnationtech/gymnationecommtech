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
        'gn-black': '#171A21',
        'gn-surface': '#1E222B',
        'gn-surface-light': '#262B36',
        'gn-border': '#343B49',
        'gn-border-light': '#465063',
        'gn-maroon': '#7A1F25',
        'gn-maroon-dark': '#5A161B',
        'gn-gold': '#F2B91D',
        'gn-ivory': '#F4F6FA',
        'gn-muted': '#A6B0C0',
      },
      fontFamily: {
        heading: ["var(--font-jakarta, 'Plus Jakarta Sans')", "var(--font-inter, 'Inter')", 'system-ui', 'sans-serif'],
        sans: ["var(--font-inter, 'Inter')", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ["var(--font-inter, 'Inter')", 'system-ui', '-apple-system', 'sans-serif'],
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
