import type { Config } from 'tailwindcss';
import colors from 'tailwindcss/colors';

/* One brand family: the peacock scale stands in for every blue/indigo/violet utility. */
const peacock = {
  50: '#EFF8F5', 100: '#DDF0EA', 200: '#B9DFD4', 300: '#86C6B7', 400: '#45A493',
  500: '#17877A', 600: '#0B7268', 700: '#095A54', 800: '#084A45', 900: '#083E3B', 950: '#062B2A',
};

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    colors: {
      inherit: 'inherit',
      current: 'currentColor',
      transparent: 'transparent',
      white: '#FFFFFF',
      black: '#062B2A',
      slate: colors.slate,
      gray: colors.slate,
      zinc: colors.zinc,
      neutral: colors.slate,
      stone: colors.slate,
      indigo: peacock,
      violet: peacock,
      blue: peacock,
      sky: colors.sky,
      cyan: colors.cyan,
      teal: colors.teal,
      emerald: colors.emerald,
      green: colors.emerald,
      amber: colors.amber,
      yellow: colors.amber,
      orange: colors.orange,
      red: colors.rose,
      rose: colors.rose,
      pink: colors.rose,
    },
    extend: {
      colors: {
        midnight: '#062B2A',
        navySurface: '#0A3B39',
        electric: '#0B7268',
        deepIndigo: '#095A54',
        marigold: '#FFB627',
        digitalTeal: '#1FB592',
        pearl: '#F5F8F6',
        lavender: '#E3F1EC',
        subtleBorder: '#DAE5E1',
        royal: 'var(--nd-royal)',
        soft: 'var(--nd-soft)',
        ink: {
          primary: '#0C2422',
          secondary: '#2C4643',
          muted: '#546C68',
          inverse: '#F5F8F6',
          success: '#0E8A6B',
        },
        navy: {
          50: '#F5F8F6',
          100: '#EBF2EF',
          200: '#DAE5E1',
          300: '#BFD0CB',
          400: '#8FA8A3',
          500: '#546C68',
          600: '#3E5955',
          700: '#2C4643',
          800: '#123F3C',
          900: '#0A3B39',
          950: '#062B2A',
        },
        brand: {
          50: '#E3F1EC',
          100: '#C9E6DD',
          200: '#A3D4C7',
          300: '#74BDAC',
          400: '#3F9E8C',
          500: '#0B7268',
          600: '#095A54',
          700: '#084A45',
          800: '#083E3B',
          900: '#073332',
          950: '#062B2A',
        },
        accent: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          500: '#1FB592',
          600: '#0E8A6B',
          700: '#0F766E',
        },
        surface: {
          white: '#FFFFFF',
          light: '#F5F8F6',
          lavender: '#E3F1EC',
          border: '#DAE5E1',
        },
      },
      fontFamily: {
        sans: ['var(--font-anek)', 'var(--font-anek-telugu)', 'var(--font-anek-devanagari)', 'system-ui', 'sans-serif'],
        display: ['var(--font-anek)', 'var(--font-anek-telugu)', 'var(--font-anek-devanagari)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-anek)', 'var(--font-anek-telugu)', 'var(--font-anek-devanagari)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 28px -12px rgba(6,43,42, 0.08)',
        glass: '0 12px 36px -12px rgba(6,43,42, 0.18)',
        glow: '0 12px 32px -10px rgba(11,114,104, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
