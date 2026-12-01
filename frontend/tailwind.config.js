/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkblue: {
          950: '#070F1E', // deepest midnight navy
          900: '#0B172E', // primary dark background
          850: '#0F1F3D', // elevated dark surface
          800: '#152A52', // dark card surface
          750: '#1A3366', // dark interactive hover
          700: '#1E3A75', // dark border highlight
          600: '#2563EB', // vibrant royal blue
          500: '#3B82F6', // bright blue
          400: '#60A5FA',
          100: '#DBEAFE',
          50: '#EFF6FF',
        },
        navy: {
          950: '#050B14',
          900: '#0A1424',
          850: '#0E1C33',
          800: '#132442',
          700: '#1D345C',
          600: '#274577',
        },
        brand: {
          darkblue: '#0B172E',
          royal: '#1E40AF',
          blue: '#2563EB',
          teal: '#0E7490',
          cyan: '#06B6D4',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        'card-light': '0 4px 6px -1px rgba(15, 23, 42, 0.05), 0 2px 4px -1px rgba(15, 23, 42, 0.03)',
        'card-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.4)',
        'glow-blue': '0 0 20px -3px rgba(37, 99, 235, 0.25)',
      }
    },
  },
  plugins: [],
}
