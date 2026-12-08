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
        navy: {
          50: '#F3EBDD',
          100: '#DDE8DC',
          200: '#B99B7B',
          400: '#87966A',
          500: '#87966A',
          700: '#244B38',
          800: '#292D29',
          900: '#244B38',
          950: '#1A3628',
        },
        brand: {
          50: '#FFF9F0',
          100: '#F3EBDD',
          200: '#E5D3B3',
          300: '#D4B684',
          400: '#C49A55',
          500: '#C49A55',
          600: '#A98242',
          700: '#8B6830',
          800: '#6D5023',
          900: '#4F3918',
          950: '#2E200C',
        },
        surface: {
          white: '#FFF9F0',
          light: '#F3EBDD',
          lavender: '#DDE8DC',
          border: '#D9CDBB',
        },
        ink: {
          primary: '#292D29',
          secondary: '#87966A',
          success: '#244B38',
        },
        emerald: {
          50: '#DDE8DC',
          100: '#C9DBC8',
          200: '#A6C4A4',
          500: '#244B38',
          600: '#244B38',
          700: '#1B392A',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-jakarta)', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 14px 36px -10px rgba(41, 45, 41, 0.14)',
        card: '0 16px 32px -16px rgba(41, 45, 41, 0.18), 0 5px 0 -1px #E3D6C3',
        glow: '0 16px 40px -12px rgba(196, 154, 85, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
