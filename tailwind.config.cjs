/** @type {import('tailwindcss').Config} */

// Les deux polices du site, hébergées dans public/fonts (déclarées dans src/index.css).
const texte = ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'];
const titres = ['"Sometype Mono"', 'ui-monospace', 'monospace'];

module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Les couleurs viennent des variables de src/index.css.
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        destructive: 'hsl(var(--destructive))',
        muted: {
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        card: 'hsl(var(--card))'
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)'
      },
      fontFamily: {
        sans: texte,
        mono: titres,
        display: titres
      }
    }
  },
}
