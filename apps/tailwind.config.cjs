/** @type {import('tailwindcss').Config} */

const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['Inter var', ...defaultTheme.fontFamily.sans],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        brand: {
          DEFAULT: 'hsl(var(--brand))',
          foreground: 'hsl(var(--brand-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
        },
        information: {
          DEFAULT: 'hsl(var(--information))',
          foreground: 'hsl(var(--information-foreground))',
        },
        disabled: {
          DEFAULT: 'hsl(var(--disabled))',
          foreground: 'hsl(var(--disabled-foreground))',
        },
        overlay: 'hsl(var(--overlay))',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        operational: 'var(--elevation-1)',
        raised: 'var(--elevation-2)',
      },
      zIndex: {
        shell: 'var(--z-shell)',
        overlay: 'var(--z-overlay)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        standard: 'var(--duration-standard)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
      },
      spacing: {
        operational: 'var(--space-operational)',
        page: 'var(--space-page)',
        section: 'var(--space-section)',
        toolbar: 'var(--space-toolbar)',
        form: 'var(--space-form)',
        'table-cell-x': 'var(--table-cell-x)',
        'table-cell-y': 'var(--table-cell-y)',
      },
      height: {
        control: 'var(--control-height)',
        touch: 'var(--touch-target-min)',
        'table-row': 'var(--table-row-height)',
      },
      fontSize: {
        'page-title': [
          'var(--font-size-page-title)',
          { lineHeight: 'var(--line-height-page-title)', fontWeight: '700' },
        ],
        'section-title': [
          'var(--font-size-section-title)',
          { lineHeight: 'var(--line-height-section-title)', fontWeight: '600' },
        ],
        body: ['var(--font-size-body)', { lineHeight: 'var(--line-height-body)' }],
        label: [
          'var(--font-size-label)',
          { lineHeight: 'var(--line-height-label)', fontWeight: '600' },
        ],
        table: ['var(--font-size-table)', { lineHeight: 'var(--line-height-table)' }],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate'), require('@tailwindcss/typography')],
};
