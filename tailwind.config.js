/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        display: ['"Cinzel"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        reading: ['"Cormorant Garamond"', '"Literata"', 'Georgia', 'serif'],
      },
      colors: {
        canvas: "var(--canvas)",
        rail: "var(--rail)",
        panel: "var(--panel)",
        "panel-elevated": "var(--panel-elevated)",
        "active-tab": "var(--active-tab)",
        line: "var(--line)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        faint: "var(--faint)",
        gold: "var(--gold)",
        "gold-ink": "var(--gold-ink)",
        "on-gold": "var(--on-gold)",
        "teal-ink": "var(--teal-ink)",
        violet: "var(--storm-violet)",
      },
      borderRadius: {
        card: "12px",
        panel: "20px",
      },
    },
  },
  plugins: [],
};
