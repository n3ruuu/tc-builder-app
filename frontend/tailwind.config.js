/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ["'DM Serif Display'", 'serif'],
        mono: ["'JetBrains Mono'", 'monospace'],
        sans: ["'DM Sans'", 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#f8fafc',
          900: '#edf2f7',
          800: '#e2e8f0',
          700: '#cbd5e1',
          600: '#94a3b8',
          500: '#64748b',
          300: '#cbd5e1',
          200: '#e2e8f0',
          100: '#f8fafc',
          50: '#ffffff',
        },
        acid: {
          400: '#84cc16',
          500: '#65a30d',
          600: '#4d7c0f',
        },
        sky: {
          400: '#38d9f5',
          500: '#1bc8e8',
        },
        rose: {
          400: '#f96b8a',
          500: '#f04d6e',
        },
      },
      animation: {
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)',
        'fade-in': 'fadeIn 0.3s ease',
        'spin-slow': 'spin 3s linear infinite',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        slideUp: {
          '0%': { opacity: 0, transform: 'translateY(16px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}
