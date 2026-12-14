/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"IM Fell English"', 'Fraunces', 'Georgia', 'serif'],
        cinzel: ['Cinzel', 'Georgia', 'serif'],
        display: ['"Cinzel Decorative"', 'Cinzel', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Deep charcoal surface scale used across the UI
        ink: {
          950: '#0c0d10',
          900: '#121419',
          850: '#171a20',
          800: '#1d2028',
          700: '#2a2e38',
          600: '#3a3f4b',
        },
        paper: '#f4efe6', // crisp off-white for typography
      },
    },
  },
  plugins: [],
};
