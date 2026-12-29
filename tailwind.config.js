/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}', './admin/index.html', './admin/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#49372d',
        ink: '#49372d',
        muted: '#766b63',
        canvas: '#faf7f2',
        line: '#e5dbcf',
        lime: '#d6bd8d',
        moss: '#624c40',
        ivory: '#faf7f2',
        sand: '#efe6da',
        champagne: '#b89560',
        rose: '#a14d68',
        teal: '#337b88',
        charcoal: '#2b2028',
      },
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
      },
      boxShadow: {
        panel: '0 2px 8px rgba(24, 50, 75, .035), 0 18px 45px rgba(24, 50, 75, .07)',
      },
    },
  },
  plugins: [],
};
