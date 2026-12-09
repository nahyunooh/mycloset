/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF8F5', sand: '#EDE9E3', line: '#E2DDD5', ink: '#3A3631', mute: '#8C857B', accent: '#8A6F52',
      },
    },
  },
  plugins: [],
};
