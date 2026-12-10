/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        psy: {
          dark: '#0E2A47',    // Teget
          blue: '#287BCB',    // Plava
          turquoise: '#16A6B5', // Tirkizna
          light: '#70B9F2',   // Svetloplava
          500: '#287BCB',     // Plava - primary
          600: '#0E2A47',     // Teget - secondary
        },
        dark: {
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
      },
    },
  },
  plugins: [],
}
