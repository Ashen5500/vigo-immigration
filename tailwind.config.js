/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        vigo: {
          navy: '#071B36',
          'navy-mid': '#0D2C56',
          'navy-light': '#153E75',
          gold: '#E5A91A',
          'gold-bright': '#F6C23E',
          'gold-dark': '#B8800C',
          'gold-soft': '#FEF9EB',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(7 27 54 / 0.04), 0 1px 2px -1px rgb(7 27 54 / 0.04)',
        elevated: '0 12px 32px -10px rgb(7 27 54 / 0.14)',
        glow: '0 0 24px -4px rgb(229 169 26 / 0.25)',
      },
    },
  },
  plugins: [],
};
