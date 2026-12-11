import * as React from 'react';

import { EmptyState } from '@/components/states';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import DataTablePagination from './data-table-pagination';

export type DataTableColumn<Row> = {
  id: string;
  header: React.ReactNode;
  cell: (row: Row) => React.ReactNode;
  /** `end` right-aligns the header and the cells of a number or an amount, with even digits. */
  align?: 'end';
  className?: string;
};
const columnClass = (
  column: Pick<DataTableColumn<never>, 'align' | 'className'>,
) => cn(column.align === 'end' && 'text-right tabular-nums', column.className);

export type PaginationMetadata = {
  page: number;
  pageSize: number;
  totalPages?: number;
  totalRecords?: number;
};
/** Loading, error and empty-result states belong to the caller, usually `QueryList`. */
export type DataTableProps<Row> = {
  data: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  getRowId: (row: Row) => string;
  pagination?: PaginationMetadata;
  onPageChange?: (page: number) => void;
  rowActions?: (row: Row) => React.ReactNode;
  /** Pointer enhancement; retain an explicit link or button for keyboard access. */
  onRowClick?: (row: Row, event: React.MouseEvent<HTMLTableRowElement>) => void;
  label?: string;
  tableClassName?: string;
  /**
   * Titles each run of consecutive rows that share a key, such as the Property of a list sorted
   * by Property. A run that continues on the next page starts again with its title.
   */
  groupBy?: { key: (row: Row) => string; title: (row: Row) => React.ReactNode };
};

export const DataTable = <Row,>({
  data,
  columns,
  getRowId,
  pagination,
  onPageChange,
  rowActions,
  onRowClick,
  label,
  tableClassName,
  groupBy,
}: DataTableProps<Row>) => {
  const t = useTranslate();

  if (!data.length) return <EmptyState />;
  const totalPages = pagination
    ? pagination.totalPages ??
      (pagination.totalRecords !== undefined
        ? Math.max(1, Math.ceil(pagination.totalRecords / pagination.pageSize))
        : data.length === pagination.pageSize
          ? pagination.page + 1
          : pagination.page)
    : 1;

  // Each run of rows that share a group key is its own row group, so the title names its rows.
  const runs: { title: React.ReactNode; rows: Row[] }[] = [];

  for (const row of data) {
    const last = runs.at(-1);

    if (last && (!groupBy || groupBy.key(last.rows[0]) === groupBy.key(row))) {
      last.rows.push(row);
    } else {
      runs.push({ title: groupBy ? groupBy.title(row) : null, rows: [row] });
    }
  }

  return (
    <div className="space-y-2">
      <TableElement aria-label={label} className={tableClassName}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead className={columnClass(column)} key={column.id}>
                {column.header}
              </TableHead>
            ))}
            {rowActions && (
              <TableHead className="text-right">
                {t('common:actions')}
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        {runs.map((run, index) => (
          <TableBody key={index}>
            {run.title !== null && (
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead
                  colSpan={columns.length + (rowActions ? 1 : 0)}
                  scope="rowgroup"
                  className="h-auto text-body normal-case tracking-normal text-foreground"
                >
                  {run.title}
                </TableHead>
              </TableRow>
            )}
            {run.rows.map((row) => (
              <React.Fragment key={getRowId(row)}>
                <TableRow
                  className={
                    onRowClick
                      ? 'cursor-pointer focus-within:bg-muted/50'
                      : undefined
                  }
                  onClick={
                    onRowClick
                      ? (event) => {
                          if (
                            event.defaultPrevented ||
                            event.button !== 0 ||
                            event.ctrlKey ||
                            event.metaKey ||
                            event.shiftKey ||
                            event.altKey ||
                            window.getSelection()?.toString() ||
                            (event.target instanceof Element &&
                              event.target.closest(
                                'a, button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="combobox"], [role="menuitem"], [contenteditable]:not([contenteditable="false"]), [data-row-click-ignore]',
                              ))
                          )
                            return;
                          onRowClick(row, event);
                        }
                      : undefined
                  }
                >
                  {columns.map((column) => (
                    <TableCell className={columnClass(column)} key={column.id}>
                      {column.cell(row)}
                    </TableCell>
                  ))}
                  {rowActions && (
                    <TableCell className="text-right">
                      {rowActions(row)}
                    </TableCell>
                  )}
                </TableRow>
              </React.Fragment>
            ))}
          </TableBody>
        ))}
      </TableElement>
      {pagination && (
        <footer className="pt-3">
          <DataTablePagination
            currentPage={pagination.page}
            onPageChange={onPageChange}
            totalPages={totalPages}
            totalRecords={pagination.totalRecords}
          />
        </footer>
      )}
    </div>
  );
};
