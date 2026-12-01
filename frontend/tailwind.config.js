/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        emeraldBrand: {
          DEFAULT: '#003835',
          dark: '#002C2A',
          footer: '#014745',
          trust: '#003B3A',
          soft: '#E6F4F1',
        },
        midnight: {
          DEFAULT: '#0B1324',
          hover: '#17223B',
        },
        grace: {
          burgundy: '#003835',
          wine: '#014745',
          deepWine: '#002C2A',
          roseGold: '#94A3B8',
          roseGoldLight: '#CBD5E1',
          blush: '#F3F4F6',
          blushLight: '#F9FAFB',
          champagne: '#F59E0B',
          gold: '#F59E0B',
          dark: '#111827',
          muted: '#6B7280',
          border: '#E5E7EB',
          bg: '#FFFFFF',
        },
        lumiere: {
          bg: '#FFFFFF',
          card: '#FFFFFF',
          lavender: '#F3EEFA',
          softLilac: '#EAE0F5',
          lilac: '#D8B4FE',
          lilacDark: '#003835',
          purple: '#003835',
          deepPurple: '#002C2A',
          royalPurple: '#0B1324',
          darkNavy: '#0B1324',
          grayText: '#4B5563',
          mutedText: '#6B7280',
          border: '#E5E7EB',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        script: ['Caveat', 'cursive'],
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
