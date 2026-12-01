/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './account/**/*.html', './admin/**/*.html', './services/**/*.html', './store/**/*.html', './market/**/*.html', './products/**/*.html', './scripts/**/*.mjs', './src/**/*.{js,css}'],
  theme: {
    extend: {
      // Colours come from the skin channels in src/main.css (matte · maroon · light).
      colors: {
        obsidian: 'rgb(var(--c-obsidian) / <alpha-value>)',
        deepMatte: 'rgb(var(--c-deep) / <alpha-value>)',
        graphite: 'rgb(var(--c-graphite) / <alpha-value>)',
        softWhite: 'rgb(var(--c-soft) / <alpha-value>)',
        industrialLime: 'rgb(var(--c-lime) / <alpha-value>)',
        mutedNeon: 'rgb(var(--c-neon) / <alpha-value>)',
        dullOlive: 'rgb(var(--c-olive) / <alpha-value>)',
        industrialSage: 'rgb(var(--c-sage) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
