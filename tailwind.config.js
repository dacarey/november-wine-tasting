/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./views/**/*.ejs",
    "./public/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          50: '#fdf2f4',
          100: '#fce7eb',
          200: '#f9d0d9',
          300: '#f4a8b8',
          400: '#ec7391',
          500: '#df476e',
          600: '#c9275c',
          700: '#aa1b4d',
          800: '#8d1945',
          900: '#77183f',
        }
      }
    },
  },
  plugins: [],
}
