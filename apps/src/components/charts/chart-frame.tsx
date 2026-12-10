import { BarChart3, Table2 } from 'lucide-react';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';

import { EmptyState, ErrorState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  TableElement,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

export type ChartStatus = 'loading' | 'ready' | 'empty' | 'error';

/** The chart's data as text: the accessible alternative, and the "Xem dạng bảng" view. */
export type ChartTable = {
  /** The first column names the row; mark a number column to right-align it. */
  columns: readonly { header: string; numeric?: boolean }[];
  rows: readonly (readonly ReactNode[])[];
};

export type ChartFrameProps = {
  title: string;
  description?: string;
  status?: ChartStatus;
  /** Opens on the table; the chart is the default. */
  defaultView?: 'chart' | 'table';
  onRetry?: () => void;
  table: ChartTable;
  /** Plot height in pixels. The skeleton has the same height, so nothing jumps. */
  height?: number;
  /** Legend or note, shown under the plot and replaced by the table in the table view. */
  footer?: ReactNode;
  className?: string;
  /** The plot. It fills the width and the height above. */
  children: ReactNode;
};

/**
 * A titled panel around one chart: a skeleton while loading, an empty and an error state with
 * retry, and a switch that shows the same data as a table. Holds no data of its own and no
 * chart library, so it is safe in the main bundle.
 */
export const ChartFrame = ({
  title,
  description,
  status = 'ready',
  defaultView = 'chart',
  onRetry,
  table,
  height = 256,
  footer,
  className,
  children,
}: ChartFrameProps) => {
  const t = useTranslate();
  const headingId = useId();
  const [showTable, setShowTable] = useState(defaultView === 'table');
  const plot: CSSProperties = { height };

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'min-w-0 space-y-3 rounded-card border bg-card p-card text-card-foreground',
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={headingId} className="text-body font-semibold">
            {title}
          </h3>
          {description && (
            <p className="text-metadata text-muted-foreground">{description}</p>
          )}
        </div>
        {status === 'ready' && (
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            aria-pressed={showTable}
            onClick={() => setShowTable((value) => !value)}
          >
            {showTable ? (
              <BarChart3 className="size-4" aria-hidden="true" />
            ) : (
              <Table2 className="size-4" aria-hidden="true" />
            )}
            {showTable ? t('common:viewAsChart') : t('common:viewAsTable')}
          </Button>
        )}
      </header>

      {status === 'loading' && (
        <div
          role="status"
          aria-busy="true"
          aria-label={t('common:loadingData')}
          style={plot}
        >
          <Skeleton className="size-full" />
        </div>
      )}
      {status === 'empty' && <EmptyState className="min-h-0 border-0 p-0" />}
      {status === 'error' && (
        <ErrorState className="min-h-0 border-0 p-0" onRetry={onRetry} />
      )}
      {status === 'ready' &&
        (showTable ? (
          <TableElement aria-label={title} className="min-w-0">
            <TableHeader>
              <TableRow>
                {table.columns.map((column) => (
                  <TableHead
                    key={column.header}
                    className={cn(column.numeric && 'text-right')}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {table.rows.map((row, rowIndex) => (
                <TableRow key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <TableCell
                      key={cellIndex}
                      className={cn(
                        cellIndex === 0 && 'font-medium',
                        table.columns[cellIndex]?.numeric &&
                          'text-right tabular-nums',
                      )}
                    >
                      {cell}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </TableElement>
        ) : (
          <>
            <div style={plot}>{children}</div>
            {footer}
          </>
        ))}
    </section>
  );
};
