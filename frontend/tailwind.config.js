/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#F7F4EF',
        surface: {
          light: '#FBF9F5',
          white: '#FFFFFF'
        },
        border: '#E7E1D7',
        ink: '#1F2421',
        muted: '#5C635D',
        charcoal: '#1F2421',
        terracotta: {
          DEFAULT: '#C4612F',
          hover: '#A94E22',
          tint: '#F2E3D6'
        }
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
