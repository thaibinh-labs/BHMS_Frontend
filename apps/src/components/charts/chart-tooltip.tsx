import { cn } from '@/utils/cn';

import { swatchClass, type ChartColor } from './chart-style';

export type ChartTooltipRow = {
  label: string;
  value: string;
  color?: ChartColor;
};

/** The one tooltip card every chart uses, so exact values read the same everywhere. */
export const ChartTooltip = ({
  title,
  rows,
}: {
  title?: string;
  rows: readonly ChartTooltipRow[];
}) => (
  <div className="min-w-40 space-y-1 rounded-supporting border bg-popover p-3 text-metadata text-popover-foreground shadow-raised">
    {title && <p className="font-medium">{title}</p>}
    <ul className="space-y-1">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-muted-foreground">
            {row.color && (
              <span
                aria-hidden="true"
                className={cn('size-2 rounded-detail', swatchClass[row.color])}
              />
            )}
            {row.label}
          </span>
          <span className="font-medium tabular-nums">{row.value}</span>
        </li>
      ))}
    </ul>
  </div>
);
