/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        ink: {
          DEFAULT: '#0A0A0A',
          secondary: '#525252',
          muted: '#737373',
          subtle: '#A3A3A3',
        },
        surface: {
          canvas: '#FAFAFA',
          card: '#FFFFFF',
          muted: '#F5F5F5',
          hover: '#F0F0F0',
        },
        line: {
          DEFAULT: '#E5E5E5',
          strong: '#D4D4D4',
        },
        accent: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          soft: '#EFF6FF',
        },
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(10, 10, 10, 0.04)',
        card: '0 1px 2px 0 rgba(10, 10, 10, 0.03), 0 0 0 1px rgba(10, 10, 10, 0.06)',
        elevated: '0 8px 24px -4px rgba(10, 10, 10, 0.08), 0 2px 6px -1px rgba(10, 10, 10, 0.04)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-up': 'fade-up 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'scale-in': 'scale-in 180ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
