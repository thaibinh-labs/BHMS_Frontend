import * as React from 'react';

import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from '@/components/states';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useTranslate } from '@/lib/i18n/instance';

import DataTablePagination from './data-table-pagination';

export type DataTableColumn<Row> = {
  id: string;
  header: React.ReactNode;
  cell: (row: Row) => React.ReactNode;
  className?: string;
};
export type PaginationMetadata = {
  page: number;
  pageSize: number;
  totalPages?: number;
  totalRecords?: number;
};
export type DataTableState =
  | 'ready'
  | 'loading'
  | 'empty'
  | 'error'
  | 'forbidden';
export type DataTableProps<Row> = {
  data: readonly Row[];
  columns: readonly DataTableColumn<Row>[];
  getRowId: (row: Row) => string;
  state?: DataTableState;
  pagination?: PaginationMetadata;
  onPageChange?: (page: number) => void;
  rowActions?: (row: Row) => React.ReactNode;
  /** Pointer enhancement; retain an explicit link or button for keyboard access. */
  onRowClick?: (row: Row, event: React.MouseEvent<HTMLTableRowElement>) => void;
  label?: string;
  tableClassName?: string;
};

export const DataTable = <Row,>({
  data,
  columns,
  getRowId,
  state = 'ready',
  pagination,
  onPageChange,
  rowActions,
  onRowClick,
  label,
  tableClassName,
}: DataTableProps<Row>) => {
  const t = useTranslate();

  if (state === 'loading')
    return <LoadingState label={t('common:loadingList')} />;
  if (state === 'error') return <ErrorState />;
  if (state === 'forbidden') return <ForbiddenState />;
  if (state === 'empty' || !data.length) return <EmptyState />;
  const totalPages = pagination
    ? pagination.totalPages ??
      (data.length === pagination.pageSize
        ? pagination.page + 1
        : pagination.page)
    : 1;

  return (
    <div className="space-y-2">
      <TableElement aria-label={label} className={tableClassName}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead className={column.className} key={column.id}>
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
        <TableBody>
          {data.map((row) => (
            <TableRow
              key={getRowId(row)}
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
                <TableCell className={column.className} key={column.id}>
                  {column.cell(row)}
                </TableCell>
              ))}
              {rowActions && (
                <TableCell className="text-right">{rowActions(row)}</TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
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
