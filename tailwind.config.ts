import type { Config } from 'tailwindcss';
import colors from 'tailwindcss/colors';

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
      black: '#0B1830',
      slate: colors.slate,
      gray: colors.slate,
      zinc: colors.slate,
      neutral: colors.slate,
      stone: colors.slate,
      blue: {
        50:'#FFF9F0',100:'#FAF3E3',200:'#E7D8C2',300:'#D5BC91',400:'#C8792C',
        500:'#584632',600:'#584632',700:'#584632',800:'#2D2116',900:'#2D2116',950:'#1D1610'
      },
      sky: colors.blue,
      cyan: colors.blue,
      teal: colors.blue,
      green: colors.blue,
      emerald: {
        50:'#FFF9F0',100:'#FAF3E3',500:'#584632',600:'#584632',700:'#584632',800:'#584632',900:'#2D2116'
      },
      lime: colors.blue,
      yellow: colors.amber,
      amber: colors.amber,
      orange: colors.amber,
      red: colors.amber,
      rose: {
        50:'#FFF9F0',100:'#FAF3E3',500:'#C8792C',600:'#584632',700:'#584632'
      },
      pink: colors.amber,
      fuchsia: colors.blue,
      purple: colors.blue,
      violet: colors.blue,
      indigo: colors.blue,
    },
    extend: {
      colors: {
        royal: 'var(--nd-royal)', soft: 'var(--nd-soft)', ink: {primary:'#584632', secondary:'#6E5A47',success:'#166534'},
        navy: {50:'#FFF9F0',100:'#FAF3E3',200:'#E7D8C2',400:'#6E5A47',500:'#6E5A47',700:'#584632',800:'#584632',900:'#584632',950:'#2D2116'},
        brand: {50:'#FFF9F0',100:'#FAF3E3',200:'#F4D9A0',300:'#E7C980',400:'#C8792C',500:'#C8792C',600:'#584632',700:'#584632',800:'#584632',900:'#2D2116',950:'#1D1610'},
        surface: {white:'#FFFFFF',light:'#FFF9F0',lavender:'#FAF3E3',border:'rgba(88,70,50,.16)'},
      },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {card:'0 3px 12px #26364a08',glass:'0 3px 12px #26364a08',glow:'0 3px 12px #26364a08'},
    },
  },
  plugins: [],
};

export default config;
