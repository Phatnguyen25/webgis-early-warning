/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      colors: {
        'accent-cyan':   '#00d4ff',
        'accent-green':  '#00ff88',
        'accent-orange': '#ff6b35',
        'accent-red':    '#ff3b3b',
      },
    },
  },
  plugins: [],
};
