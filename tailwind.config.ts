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
          50: '#F1F4FA',
          100: '#DCE3F2',
          200: '#B8C7E5',
          500: '#354E85',
          700: '#1A2D59',
          800: '#13224A',
          900: '#0D1B3E',
          950: '#08122B',
        },
        brand: {
          50: '#FFF7F2',
          100: '#FFEDE0',
          200: '#FFD8BD',
          300: '#FFBA8C',
          400: '#FF924D',
          500: '#FF6B1A',
          600: '#EA580C',
          700: '#C2410C',
          800: '#9A3412',
          900: '#7C2D12',
          950: '#431407',
        },
        accent: {
          50: '#EFF8FF',
          100: '#DBEAFE',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0F9D8A',
          700: '#0F766E',
        },
        slate: {
          850: '#172033',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 12px 36px -10px rgba(13, 27, 62, 0.10)',
        card: '0 8px 28px -8px rgba(13, 27, 62, 0.08)',
        glow: '0 16px 40px -12px rgba(255, 107, 26, 0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
