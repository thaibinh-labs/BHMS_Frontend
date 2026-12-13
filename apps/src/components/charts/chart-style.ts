/** The five series tokens, `--chart-1` … `--chart-5` (see DESIGN.md for what each one is for). */
export type ChartColor = 1 | 2 | 3 | 4 | 5;

/** For SVG attributes. The tokens hold RGB channels, so every colour goes through `rgb(var())`. */
export const chartColor = (color: ChartColor) => `rgb(var(--chart-${color}))`;
export const tokenColor = (token: 'border' | 'card' | 'muted') =>
  `rgb(var(--${token}))`;

/** The same tokens as a class, for HTML swatches. Written out so Tailwind finds them. */
export const swatchClass: Record<ChartColor, string> = {
  1: 'bg-chart-1',
  2: 'bg-chart-2',
  3: 'bg-chart-3',
  4: 'bg-chart-4',
  5: 'bg-chart-5',
};

/** Milliseconds. Recharts switches all of them off for `prefers-reduced-motion` in `auto` mode. */
export const chartMotion = {
  columns: 600,
  columnStagger: 40,
  bars: 500,
  tooltip: 120,
} as const;

/** `auto` follows the reduced-motion preference; a page passes `false` once its entry has played. */
export type ChartAnimation = boolean | 'auto';

export const axisTick = { className: 'fill-muted-foreground text-metadata' };

/** A value a screen reader or a tooltip can use when a bar has no number to draw. */
export const missingValue = '–';
