/** @type {import('tailwindcss').Config} */

const defaultTheme = require('tailwindcss/defaultTheme');

const withOpacity =
  (variableName) =>
  ({ opacityValue }) =>
    opacityValue === undefined
      ? `rgb(var(${variableName}))`
      : `rgb(var(${variableName}) / ${opacityValue})`;

module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1280px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', ...defaultTheme.fontFamily.sans],
      },
      backgroundImage: {
        'brand-gradient': 'var(--brand-gradient)',
      },
      colors: {
        ocean: {
          950: withOpacity('--ocean-950'),
          900: withOpacity('--ocean-900'),
          700: withOpacity('--ocean-700'),
          600: withOpacity('--ocean-600'),
          500: withOpacity('--ocean-500'),
          400: withOpacity('--ocean-400'),
          300: withOpacity('--ocean-300'),
          200: withOpacity('--ocean-200'),
          100: withOpacity('--ocean-100'),
        },
        'success-surface': withOpacity('--success-surface'),
        'warning-surface': withOpacity('--warning-surface'),
        'destructive-surface': withOpacity('--destructive-surface'),
        'information-surface': withOpacity('--information-surface'),
        'brand-foreground': withOpacity('--brand-foreground'),
        'brand-muted': withOpacity('--brand-muted'),
        'brand-accent': withOpacity('--brand-accent'),
        'brand-surface': withOpacity('--brand-surface'),
        'brand-border': withOpacity('--brand-border'),
        'brand-deep': withOpacity('--brand-deep'),
        'brand-mid': withOpacity('--brand-mid'),
        'brand-dark': withOpacity('--brand-dark'),
        border: withOpacity('--border'),
        input: withOpacity('--input'),
        'input-surface': withOpacity('--input-surface'),
        ring: withOpacity('--ring'),
        background: withOpacity('--background'),
        foreground: withOpacity('--foreground'),
        primary: withOpacity('--primary'),
        'primary-hover': withOpacity('--primary-hover'),
        'primary-active': withOpacity('--primary-active'),
        'primary-foreground': withOpacity('--primary-foreground'),
        brand: withOpacity('--brand'),
        secondary: withOpacity('--secondary'),
        'secondary-foreground': withOpacity('--secondary-foreground'),
        destructive: withOpacity('--destructive'),
        'destructive-text': withOpacity('--destructive-text'),
        'destructive-foreground': withOpacity('--destructive-foreground'),
        muted: withOpacity('--muted'),
        'muted-foreground': withOpacity('--muted-foreground'),
        accent: withOpacity('--accent'),
        'accent-foreground': withOpacity('--accent-foreground'),
        popover: withOpacity('--popover'),
        'popover-foreground': withOpacity('--popover-foreground'),
        card: withOpacity('--card'),
        'card-foreground': withOpacity('--card-foreground'),
        success: withOpacity('--success'),
        'success-foreground': withOpacity('--success-foreground'),
        warning: withOpacity('--warning'),
        'warning-foreground': withOpacity('--warning-foreground'),
        information: withOpacity('--information'),
        'information-foreground': withOpacity('--information-foreground'),
        sidebar: {
          DEFAULT: withOpacity('--sidebar'),
          foreground: withOpacity('--sidebar-foreground'),
          primary: withOpacity('--sidebar-primary'),
          'primary-foreground': withOpacity('--sidebar-primary-foreground'),
          accent: withOpacity('--sidebar-accent'),
          'accent-foreground': withOpacity('--sidebar-accent-foreground'),
          border: withOpacity('--sidebar-border'),
          ring: withOpacity('--sidebar-ring'),
        },
        disabled: {
          DEFAULT: withOpacity('--disabled'),
          foreground: withOpacity('--disabled-foreground'),
        },
        overlay: 'rgb(var(--overlay))',
        'chart-1': withOpacity('--chart-1'),
        'chart-2': withOpacity('--chart-2'),
        'chart-3': withOpacity('--chart-3'),
        'chart-4': withOpacity('--chart-4'),
        'chart-5': withOpacity('--chart-5'),
      },
      borderRadius: {
        supporting: 'var(--radius-supporting)',
        control: 'var(--radius-control)',
        card: 'var(--radius-card)',
        overlay: 'var(--radius-overlay)',
        detail: 'var(--radius-detail)',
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
        notification: 'var(--z-notification)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        standard: 'var(--duration-standard)',
      },
      transitionTimingFunction: {
        standard: 'var(--ease-standard)',
      },
      maxWidth: {
        page: 'var(--page-max-width)',
        'page-wide': 'var(--page-width-wide)',
        'page-narrow': 'var(--page-width-narrow)',
        'page-prose': 'var(--page-width-prose)',
      },
      spacing: {
        content: 'var(--content-gutter)',
        sidebar: 'var(--sidebar-width)',
        'sidebar-collapsed': 'var(--sidebar-collapsed-width)',
        header: 'var(--header-height)',
        control: 'var(--control-height)',
        touch: 'var(--touch-target-min)',
        card: 'var(--card-padding)',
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
        metadata: [
          'var(--font-size-metadata)',
          { lineHeight: 'var(--line-height-metadata)' },
        ],
        'page-title': [
          'var(--font-size-page-title)',
          { lineHeight: 'var(--line-height-page-title)', fontWeight: '600' },
        ],
        'section-title': [
          'var(--font-size-section-title)',
          { lineHeight: 'var(--line-height-section-title)', fontWeight: '600' },
        ],
        body: [
          'var(--font-size-body)',
          { lineHeight: 'var(--line-height-body)' },
        ],
        label: [
          'var(--font-size-label)',
          { lineHeight: 'var(--line-height-label)', fontWeight: '600' },
        ],
        table: [
          'var(--font-size-table)',
          { lineHeight: 'var(--line-height-table)' },
        ],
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
