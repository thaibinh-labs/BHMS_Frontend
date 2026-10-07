import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import * as React from 'react';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from '@/components/ui/pagination';
import { usePagination } from '@/hooks/use-pagination';

export type DataTablePaginationProps = {
  currentPage: number;
  totalPages: number;
  totalRecords?: number;
  onPageChange?: (page: number) => void;
  paginationItemsToDisplay?: number;
};

const pageHref = (page: number) => `#page-${page}`;

export const DataTablePagination = ({
  currentPage,
  totalPages,
  totalRecords,
  onPageChange,
  paginationItemsToDisplay = 5,
}: DataTablePaginationProps) => {
  const { pages, showLeftEllipsis, showRightEllipsis } = usePagination({
    currentPage,
    paginationItemsToDisplay,
    totalPages,
  });
  const canPrevious = currentPage > 1;
  const canNext = currentPage < totalPages;

  const goToPage =
    (page: number) => (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      if (page !== currentPage && page >= 1 && page <= totalPages) {
        onPageChange?.(page);
      }
    };

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <p
        aria-live="polite"
        className="min-w-32 flex-1 text-sm text-muted-foreground"
      >
        {totalRecords === undefined ? (
          <>
            Trang <span className="text-foreground">{currentPage}</span>
          </>
        ) : (
          `${totalRecords} bản ghi`
        )}
      </p>
      <Pagination aria-label="Phân trang danh sách" className="mx-0 w-auto">
        <PaginationContent>
          <PaginationItem>
            <PaginationLink
              aria-disabled={!canPrevious}
              aria-label="Trang trước"
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              href={pageHref(currentPage - 1)}
              onClick={goToPage(currentPage - 1)}
              size="default"
            >
              <ChevronLeftIcon aria-hidden="true" />
              <span className="hidden sm:inline">Trước</span>
            </PaginationLink>
          </PaginationItem>
          {showLeftEllipsis && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}
          {pages.map((page) => (
            <PaginationItem key={page}>
              <PaginationLink
                aria-label={`Trang ${page}`}
                href={pageHref(page)}
                isActive={page === currentPage}
                size="sm"
                onClick={goToPage(page)}
              >
                {page}
              </PaginationLink>
            </PaginationItem>
          ))}
          {showRightEllipsis && (
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
          )}
          <PaginationItem>
            <PaginationLink
              aria-disabled={!canNext}
              aria-label="Trang sau"
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              href={pageHref(currentPage + 1)}
              onClick={goToPage(currentPage + 1)}
              size="default"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRightIcon aria-hidden="true" />
            </PaginationLink>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
};

export default DataTablePagination;
