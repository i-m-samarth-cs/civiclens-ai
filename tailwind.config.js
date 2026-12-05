/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './client/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        civic: {
          50: '#F0F6F9',
          100: '#DAE8EF',
          200: '#B4D1DF',
          300: '#7FB2C7',
          400: '#3898B8',
          500: '#0B4F6C',
          600: '#083D54',
          700: '#062D3E',
          800: '#041E29',
        },
        tealaccent: {
          50: '#F0FDFA',
          100: '#CCFBF1',
          600: '#0F766E',
          700: '#115E59',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
