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
        royal: 'var(--nd-royal)', soft: 'var(--nd-soft)', ink: {primary:'#26364A', secondary:'#64748B',success:'#16A34A'},
        navy: {50:'#F5F8FC',100:'#EAF3FF',200:'#CBD5E1',400:'#64748B',500:'#64748B',700:'#1D4ED8',800:'#334155',900:'#0B1830',950:'#0B1830'},
        brand: {50:'#F5F8FC',100:'#EAF3FF',200:'#CBD5E1',300:'#2563EB',400:'#2563EB',500:'#2563EB',600:'#1D4ED8',700:'#1D4ED8',800:'#142C50',900:'#0B1830',950:'#0B1830'},
        surface: {white:'#FFFFFF',light:'#F5F8FC',lavender:'#EAF3FF',border:'#CBD5E1'},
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
