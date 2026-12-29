/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Cormorant Garamond', 'Georgia', 'serif'],
      },
      colors: {
        ink: '#49372d',
        muted: '#766b63',
        canvas: '#faf7f2',
        line: '#e5dbcf',
        forest: '#49372d',
        lime: '#d6bd8d',
      },
      boxShadow: {
        panel: '0 2px 8px rgba(27, 41, 33, .035), 0 14px 34px rgba(27, 41, 33, .025)',
      },
    },
  },
  plugins: [],
}
