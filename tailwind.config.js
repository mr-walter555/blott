/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Bundled variable fonts (see src/main.jsx); the static names follow as
        // fallbacks in case a locally installed copy is preferred.
        sans: ['"Inter Variable"', 'Inter', '"Segoe UI"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader Variable"', 'Newsreader', 'Georgia', 'Cambria', 'serif'],
        mono: ['"JetBrains Mono Variable"', '"JetBrains Mono"', '"Cascadia Code"', 'Consolas', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Secondary text ("pencil") — darker than before for AA contrast.
        muted: '#6b6760',
        // Warm "lamplit desk" graphite for dark mode — elevation layers
        // (body < sidebar < cards/modals < hover/inputs) without going pure black.
        gray: {
          // Light end: warm "bench / rule" neutrals instead of Tailwind's cool grays.
          50:  '#f6f5f2',
          100: '#eeece8',
          200: '#e8e6e1',
          300: '#d6d3cd',
          400: '#a8a39a',
          500: '#8a857d',
          600: '#6b6760',
          700: '#4a4640',
          800: '#24221f',
          900: '#1a1917',
          925: '#171614',
          950: '#141311',
        },
        // Walnut — Blott's single brand accent (selection, caret, primary action).
        brown: {
          50:  '#fbf5ef',
          100: '#f7ebdf',
          200: '#edd3bb',
          300: '#dfb28c',
          400: '#d98a4e',
          500: '#b8642a',
          600: '#a4521a',
          700: '#87431a',
          800: '#6b3818',
          900: '#4f2b15',
          950: '#3a2a1d',
        },
        // Design-system names (see Paper file, page 01)
        paper:    '#ffffff',
        bench:    '#f6f5f2',
        ink:      '#1c1a17',
        pencil:   '#6b6760',
        graphite: '#9a968f',
        rule:     '#e8e6e1',
        // AI accent — used only for AI surfaces, never for general UI.
        ai: {
          DEFAULT: '#4a55a2',
          wash:    '#eef0fa',
          dark:    '#9aa3e8',
          'dark-wash': '#23253a',
        },
        // Status colours (design system) — each with a dark-mode tone and
        // light/dark tints for hover and badge backgrounds.
        madder: { DEFAULT: '#b4412f', dark: '#e07a68', wash: '#f9ece9', 'dark-wash': '#3a201b' }, // destructive
        moss:   { DEFAULT: '#3f7a4e', dark: '#7fb48c', wash: '#ecf3ee', 'dark-wash': '#1e2a21' }, // success / restore
        ochre:  { DEFAULT: '#b7801a', dark: '#d9a54a', wash: '#f8f0df', 'dark-wash': '#33281a' }, // caution / guide
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'fade-out': 'fadeOut 0.2s ease-in forwards',
        'slide-up': 'slideUp 0.25s ease-out',
        'slide-in-left': 'slideInLeft 0.2s ease-out',
        'scale-in': 'scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'scale-out': 'scaleOut 0.2s cubic-bezier(0.4, 0, 1, 1) forwards',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        fadeOut: { from: { opacity: 1 }, to: { opacity: 0 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideInLeft: { from: { opacity: 0, transform: 'translateX(-8px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        scaleIn: { from: { opacity: 0, transform: 'scale(0.05)' }, to: { opacity: 1, transform: 'scale(1)' } },
        scaleOut: { from: { opacity: 1, transform: 'scale(1)' }, to: { opacity: 0, transform: 'scale(0.05)' } },
      },
      boxShadow: {
        'soft': '0 2px 15px -3px rgba(0,0,0,0.07), 0 10px 20px -2px rgba(0,0,0,0.04)',
        'glow': '0 0 20px rgba(164,82,26,0.15)',
      },
    },
  },
  safelist: [
    { pattern: /^(bg|text|border|ring|fill|stroke)-muted$/, variants: ['hover', 'focus', 'dark', 'placeholder'] },
    {
      pattern: /^(bg|text|border|ring)-brown-/,
      variants: ['hover', 'focus', 'dark', 'dark:hover', 'focus-within'],
    },
  ],
  plugins: [],
}
