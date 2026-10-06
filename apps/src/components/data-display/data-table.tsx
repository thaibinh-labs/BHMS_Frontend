import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';

import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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
  label?: string;
};
export const DataTable = <Row,>({
  data,
  columns,
  getRowId,
  state = 'ready',
  pagination,
  onPageChange,
  rowActions,
  label,
}: DataTableProps<Row>) => {
  if (state === 'loading') return <LoadingState label="Đang tải danh sách…" />;
  if (state === 'error') return <ErrorState />;
  if (state === 'forbidden') return <ForbiddenState />;
  if (state === 'empty' || !data.length) return <EmptyState />;
  const canPrevious = pagination && pagination.page > 1;
  const canNext =
    pagination &&
    (pagination.totalPages
      ? pagination.page < pagination.totalPages
      : data.length === pagination.pageSize);
  return (
    <div className="space-y-3">
      <TableElement aria-label={label}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead className={column.className} key={column.id}>
                {column.header}
              </TableHead>
            ))}
            {rowActions && (
              <TableHead className="text-right">Thao tác</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => (
            <TableRow key={getRowId(row)}>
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
        <footer className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {pagination.totalRecords === undefined
              ? `Trang ${pagination.page}`
              : `${pagination.totalRecords} bản ghi`}
          </span>
          <div className="flex gap-2">
            <Button
              aria-label="Trang trước"
              disabled={!canPrevious}
              size="sm"
              variant="outline"
              onClick={() => onPageChange?.(pagination.page - 1)}
            >
              <ChevronLeft className="size-4" />
              Trước
            </Button>
            <Button
              aria-label="Trang sau"
              disabled={!canNext}
              size="sm"
              variant="outline"
              onClick={() => onPageChange?.(pagination.page + 1)}
            >
              Sau
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </footer>
      )}
    </div>
  );
};
