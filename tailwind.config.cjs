/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono:    ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        primary: {
          50:  '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#0F2E26',
        },
        accent: {
          50:  '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
          800: '#115E59',
          900: '#134E4A',
        },
        gold: {
          50:  '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
        },
      },
      animation: {
        'blob':            'blob 7s infinite',
        'float':           'float 6s ease-in-out infinite',
        'float-slow':      'float-slow 8s ease-in-out infinite',
        'spin-slow':       'spin-slow 20s linear infinite',
        'pulse-glow':      'pulse-glow 2.5s ease-in-out infinite',
        'shimmer':         'shimmer 2s linear infinite',
        'gradient-shift':  'gradient-shift 6s ease infinite',
        'morph':           'morph 8s ease-in-out infinite',
        'marquee':         'marquee 25s linear infinite',
        'marquee-reverse': 'marquee-reverse 30s linear infinite',
        'slide-in-bottom': 'slide-in-bottom 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
        'count-up':        'count-up 1.8s ease-out both',
        'orbit':           'orbit 12s linear infinite',
        'trust-ticker':    'trust-ticker 22s linear infinite',
        'fade-in-up':      'fade-in-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        'draw-line':       'draw-line 1.2s ease-out forwards',
      },
      keyframes: {
        blob: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '25%':      { transform: 'translate(20px, -30px) scale(1.1)' },
          '50%':      { transform: 'translate(-20px, 20px) scale(0.9)' },
          '75%':      { transform: 'translate(30px, 10px) scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '33%':      { transform: 'translateY(-14px) rotate(2deg)' },
          '66%':      { transform: 'translateY(-7px) rotate(-1deg)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-20px)' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to:   { transform: 'rotate(360deg)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(16,185,129,0.28)' },
          '50%':      { boxShadow: '0 0 46px rgba(16,185,129,0.52), 0 0 70px rgba(20,184,166,0.24)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'gradient-shift': {
          '0%':   { backgroundPosition: '0% 50%' },
          '50%':  { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        morph: {
          '0%':   { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' },
          '50%':  { borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%' },
          '100%': { borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to:   { transform: 'translateX(-50%)' },
        },
        'marquee-reverse': {
          from: { transform: 'translateX(-50%)' },
          to:   { transform: 'translateX(0)' },
        },
        'slide-in-bottom': {
          from: { opacity: '0', transform: 'translateY(40px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'count-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        orbit: {
          from: { transform: 'rotate(0deg) translateX(120px) rotate(0deg)' },
          to:   { transform: 'rotate(360deg) translateX(120px) rotate(-360deg)' },
        },
        'trust-ticker': {
          from: { transform: 'translateX(-50%)' },
          to:   { transform: 'translateX(0)' },
        },
        'fade-in-up': {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'draw-line': {
          from: { strokeDashoffset: '1000' },
          to:   { strokeDashoffset: '0' },
        },
      },
      backgroundSize: {
        '300%': '300%',
        '200%': '200%',
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      boxShadow: {
        'glow-primary': '0 0 30px rgba(16,185,129,0.26), 0 0 60px rgba(16,185,129,0.08)',
        'glow-accent':  '0 0 30px rgba(20,184,166,0.26), 0 0 60px rgba(20,184,166,0.08)',
        'glow-lg':      '0 20px 60px rgba(5,150,105,0.18)',
        'glow-gold':    '0 0 30px rgba(245,158,11,0.25), 0 0 60px rgba(245,158,11,0.1)',
        'card-hover':   '0 25px 50px -12px rgba(15,46,38,0.12)',
      },
    },
  },
  plugins: [
    // Scrollbar-hide + 3D + line-clamp + custom utilities
    function({ addUtilities }) {
      addUtilities({
        '.scrollbar-none': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        },
        '.perspective': {
          perspective: '1000px',
        },
        '.preserve-3d': {
          'transform-style': 'preserve-3d',
        },
        '.backface-hidden': {
          'backface-visibility': 'hidden',
        },
        '.line-clamp-2': {
          overflow: 'hidden',
          display: '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '2',
        },
        '.line-clamp-3': {
          overflow: 'hidden',
          display: '-webkit-box',
          '-webkit-box-orient': 'vertical',
          '-webkit-line-clamp': '3',
        },
        '.font-display': {
          'font-family': "'Syne', ui-sans-serif, system-ui, sans-serif",
        },
        '.text-balance': {
          'text-wrap': 'balance',
        },
        '.content-auto': {
          'content-visibility': 'auto',
        },
      });
    },
  ],
}
