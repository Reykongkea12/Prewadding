/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', '"Noto Serif Khmer"', "Georgia", "serif"],
        khmer: ['"Noto Serif Khmer"', "serif"],
        sans: ["Inter", '"Noto Serif Khmer"', "sans-serif"],
      },
    },
  },
  plugins: [],
};
