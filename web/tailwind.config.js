/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#141413',
        accent: '#0F5132',
        'accent-hover': '#0B3D26',
        'accent-soft': '#ECF5F0',
        secondary: '#4B5550',
        muted: '#6E7470',
        border: '#E4E6E3',
        surface: '#F4F5F2',
        canvas: '#FAFAF8',
        danger: '#B42318',
        success: '#0F5132',
        warning: '#9A5B13',
      },
      fontFamily: {
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-plus-jakarta)', 'var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
