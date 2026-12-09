import { useId, type ReactNode } from 'react';

import { Card } from '@/components/ui/card';
import { cn } from '@/utils/cn';

/**
 * One summary figure with a small title, announced as a group named by that title. A tone
 * colours the border and the content, so a figure that needs attention stands out without a
 * caption saying so.
 */
export const SummaryCard = ({
  title,
  action,
  tone,
  value,
  children,
}: {
  title: string;
  action?: ReactNode;
  tone?: 'warning' | 'success';
  /** The figure, in the one size every summary row uses. */
  value?: ReactNode;
  children?: ReactNode;
}) => {
  const id = useId();

  return (
    <Card
      role="group"
      aria-labelledby={id}
      className={cn(
        'min-w-0 space-y-3 p-card',
        tone === 'warning' && 'border-warning/40 text-warning',
        tone === 'success' && 'border-success/40 text-success',
      )}
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h3 id={id} className="text-metadata font-medium text-muted-foreground">
          {title}
        </h3>
        {action}
      </div>
      {value !== undefined && (
        <p className="text-section-title font-semibold tabular-nums">{value}</p>
      )}
      {children}
    </Card>
  );
};
