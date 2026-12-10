import type { ReactNode } from 'react';

import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

/**
 * The head of a record's page: the one figure the user acts on, large, with its supporting
 * figures under it, and the facts that say what the record is about beside it. `void` strikes
 * the figure of a record that no longer counts.
 */
export const OverviewCard = ({
  label,
  value,
  tone,
  note,
  stats,
  footnote,
  children,
}: {
  label: string;
  value: ReactNode;
  tone?: 'warning' | 'success' | 'void';
  /** A line under the figure, such as a due date. */
  note?: ReactNode;
  /** `Fact`s of the supporting figures, shown under a rule. */
  stats?: ReactNode;
  footnote?: ReactNode;
  /** `Fact`s about the record, beside the figure. */
  children: ReactNode;
}) => (
  <Card className="grid gap-section p-card lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
    <div className="min-w-0 space-y-3">
      <p className="text-metadata font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          'text-page-title tabular-nums',
          tone === 'warning' && 'text-warning',
          tone === 'success' && 'text-success',
          tone === 'void' && 'text-muted-foreground line-through',
        )}
      >
        {value}
      </p>
      {note}
      {stats && (
        <dl className="grid grid-cols-2 gap-form border-t pt-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {stats}
        </dl>
      )}
      {footnote}
    </div>
    <dl className="grid min-w-0 content-start gap-form border-t pt-section sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-section lg:pt-0">
      {children}
    </dl>
  </Card>
);
