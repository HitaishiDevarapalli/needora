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
          50: '#F7F8FC',
          100: '#E8EAF0',
          200: '#CBD2E3',
          400: '#70778A',
          500: '#495477',
          700: '#18275B',
          800: '#151B35',
          900: '#101A43',
          950: '#0A112D',
        },
        brand: {
          50: '#FFF4ED',
          100: '#FFE6D5',
          200: '#FFC8A8',
          300: '#FFA170',
          400: '#FF7D3D',
          500: '#FF681E',
          600: '#F15A16',
          700: '#D1460E',
          800: '#A5370F',
          900: '#7E2C10',
          950: '#451406',
        },
        surface: {
          white: '#FFFFFF',
          light: '#F7F8FC',
          lavender: '#F0EEFF',
          border: '#E8EAF0',
        },
        ink: {
          primary: '#151B35',
          secondary: '#70778A',
          success: '#16865C',
        },
        emerald: {
          500: '#16865C',
          600: '#16865C',
          700: '#126F4C',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-jakarta)', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 12px 36px -10px rgba(16, 26, 67, 0.10)',
        card: '0 8px 28px -8px rgba(16, 26, 67, 0.08)',
        glow: '0 16px 40px -12px rgba(255, 104, 30, 0.30)',
      },
    },
  },
  plugins: [],
};

export default config;
