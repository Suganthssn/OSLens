/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', '"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        ink: '#0A0A0A',
        muted: '#52525B',
        subtle: '#F8F9FA',
        wave: '#F1F2F4',
        line: '#E5E7EB',
        hit: '#10B981',
        fault: '#EF4444',
      },
      letterSpacing: {
        editorial: '-0.03em',
      },
    },
  },
  plugins: [],
};
