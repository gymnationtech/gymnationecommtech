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
        'gn-maroon': '#841716',
        'gn-maroon-dark': '#6B1211',
        'gn-gold': '#841716',
        'gn-ivory': '#0F172A',
        'gn-muted': '#64748B',
      },
      fontFamily: {
        heading: ["var(--font-jakarta, 'Plus Jakarta Sans')", "var(--font-inter, 'Inter')", 'system-ui', 'sans-serif'],
        accent: ["var(--font-playfair, 'Playfair Display')", 'Georgia', 'serif'],
        sans: ["var(--font-inter, 'Inter')", 'system-ui', '-apple-system', 'sans-serif'],
        mono: ["var(--font-inter, 'Inter')", 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        none: '0px',
        sm: '4px',
        DEFAULT: '6px',
        md: '6px',
        lg: '8px',
        xl: '12px',
        '2xl': '16px',
        full: '9999px',
      },
    },
  },
  plugins: [],
};

export default config;
