/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Noto Sans Telugu"', '"Noto Sans Devanagari"', 'sans-serif'],
      },
      fontSize: {
        display: ['clamp(2.5rem, 7vw, 4.5rem)', { lineHeight: '1.05', letterSpacing: '-0.045em', fontWeight: '700' }],
        'page-title': ['clamp(1.875rem, 4vw, 2.5rem)', { lineHeight: '1.15', letterSpacing: '-0.03em', fontWeight: '700' }],
        'section-title': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.02em', fontWeight: '650' }],
        body: ['1rem', { lineHeight: '1.6' }],
        label: ['0.875rem', { lineHeight: '1.4', fontWeight: '600' }],
      },
      spacing: {
        page: 'var(--page-gutter)',
        section: 'var(--section-space)',
      },
      borderRadius: {
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
      },
      boxShadow: {
        panel: 'var(--shadow-panel)',
        focus: '0 0 0 3px rgb(var(--accent) / 0.28)',
      },
      colors: {
        background: 'rgb(var(--background) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        elevated: 'rgb(var(--surface-elevated) / <alpha-value>)',
        sidebar: 'rgb(var(--sidebar) / <alpha-value>)',
        text: 'rgb(var(--text) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        warning: 'rgb(var(--warning) / <alpha-value>)',
      },
    },
  },
  plugins: [],
}
