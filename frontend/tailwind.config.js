/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Evergreen ink — the brand colour. Deep enough for white text on 700.
        primary: {
          50:  '#eef4f0',
          100: '#dce7e1',
          200: '#b9d0c5',
          300: '#8fb2a2',
          400: '#5f8d78',
          500: '#3e7059',
          600: '#2a5945',
          700: '#1c4637',
          800: '#14372b',
          900: '#0d2a21',
          950: '#071b15',
        },
        // Marigold — reserved for marks, dates and calls to notice, never body text.
        accent: {
          50:  '#fdf7e9',
          100: '#faedc9',
          200: '#f2d995',
          300: '#e7be55',
          400: '#d9a427',
          500: '#946208',
          600: '#7d540a',
          700: '#63430b',
          800: '#4a320b',
          900: '#332208',
        },
        // Warm neutral. Replaces Tailwind's cool gray so paper and ink agree.
        gray: {
          50:  '#f6f4ee',
          100: '#edeae1',
          200: '#e1dcd0',
          300: '#c9c3b4',
          400: '#9c978a',
          500: '#78736a',
          600: '#5a564e',
          700: '#423f39',
          800: '#2b2925',
          900: '#191813',
          950: '#0f0f0c',
        },
        paper: '#f7f5ef',
      },
      fontFamily: {
        sans: ['Archivo', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Bitter', 'Georgia', 'Cambria', 'serif'],
      },
      borderRadius: {
        lg: '0.5rem',
        xl: '0.625rem',
        '2xl': '0.75rem',
        '3xl': '1rem',
      },
    },
  },
  plugins: [],
};
