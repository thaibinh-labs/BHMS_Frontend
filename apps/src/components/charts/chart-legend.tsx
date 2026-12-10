import { cn } from '@/utils/cn';

import { swatchClass, type ChartColor } from './chart-style';

export type ChartLegendItem = {
  label: string;
  color: ChartColor;
  /** A count or amount shown after the label. */
  value?: string;
};

/** A legend with the label in text, so a series never depends on its colour alone. */
export const ChartLegend = ({
  items,
  className,
}: {
  items: readonly ChartLegendItem[];
  className?: string;
}) => (
  <ul
    className={cn(
      'flex flex-wrap gap-x-4 gap-y-1 text-metadata text-foreground',
      className,
    )}
  >
    {items.map((item) => (
      <li key={item.label} className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={cn('size-2.5 rounded-detail', swatchClass[item.color])}
        />
        <span>{item.label}</span>
        {item.value !== undefined && (
          <span className="font-medium tabular-nums">{item.value}</span>
        )}
      </li>
    ))}
  </ul>
);
