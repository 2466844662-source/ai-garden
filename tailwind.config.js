/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        garden: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#4f7f5f',
          700: '#3a6145',
          800: '#254533',
          900: '#173125',
          950: '#0e2118',
        },
        ivory: {
          50: '#fffdf7',
          100: '#f8f4e8',
          200: '#eee4cd',
        },
        sage: {
          100: '#e8eddd',
          300: '#becb9e',
          500: '#758562',
          700: '#4c5b3d',
        },
        soil: {
          50: '#faf8f2',
          100: '#eee7d8',
          200: '#dac9ad',
          700: '#4b4033',
          900: '#231f1a',
          950: '#14120f',
        },
        sun: {
          100: '#fff2c2',
          200: '#ffe08a',
          300: '#f6c453',
          500: '#d9951b',
        },
        flower: {
          100: '#fce7f3',
          300: '#f0abfc',
          500: '#c026d3',
          700: '#86198f',
        },
        app: {
          bg: 'rgb(var(--color-bg) / <alpha-value>)',
          surface: 'rgb(var(--color-surface) / <alpha-value>)',
          glass: 'rgb(var(--color-glass) / <alpha-value>)',
          border: 'rgb(var(--color-border) / <alpha-value>)',
          text: 'rgb(var(--color-text) / <alpha-value>)',
          muted: 'rgb(var(--color-muted) / <alpha-value>)',
          primary: 'rgb(var(--color-primary) / <alpha-value>)',
          'primary-contrast': 'rgb(var(--color-primary-contrast) / <alpha-value>)',
          danger: 'rgb(var(--color-danger) / <alpha-value>)',
          warning: 'rgb(var(--color-warning) / <alpha-value>)',
          success: 'rgb(var(--color-success) / <alpha-value>)',
        },
      },
      boxShadow: {
        glass: '0 20px 60px rgb(6 78 59 / 0.12)',
        'glass-sm': '0 12px 32px rgb(6 78 59 / 0.10)',
        studio: '0 24px 70px rgb(20 18 15 / 0.18)',
        'studio-sm': '0 12px 34px rgb(20 18 15 / 0.12)',
        paper: '0 18px 45px rgb(49 43 31 / 0.10)',
        'paper-sm': '0 10px 24px rgb(49 43 31 / 0.08)',
        'paper-lg': '0 28px 80px rgb(49 43 31 / 0.16)',
        apple: '0 22px 60px rgb(0 0 0 / 0.08)',
        'apple-sm': '0 10px 30px rgb(0 0 0 / 0.05)',
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        scan: 'scan 2.8s ease-in-out infinite',
        float: 'float 4.6s ease-in-out infinite',
        reveal: 'reveal 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
        'stagger-up': 'staggerUp 0.42s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
      keyframes: {
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        scan: {
          '0%, 100%': { transform: 'translateY(-18%)', opacity: '0.2' },
          '50%': { transform: 'translateY(118%)', opacity: '0.85' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        reveal: {
          '0%': { opacity: '0', transform: 'translateY(14px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        staggerUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
