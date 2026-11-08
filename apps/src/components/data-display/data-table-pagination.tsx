import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import * as React from 'react';
import { Trans } from 'react-i18next';

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from '@/components/ui/pagination';
import { usePagination } from '@/hooks/use-pagination';
import { useTranslate } from '@/lib/i18n/instance';

export type DataTablePaginationProps = {
  currentPage: number;
  totalPages: number;
  totalRecords?: number;
  onPageChange?: (page: number) => void;
  paginationItemsToDisplay?: number;
};

const pageHref = (page: number) => `#page-${page}`;

export const DataTablePagination = ({
  currentPage: requestedPage,
  totalPages: requestedTotalPages,
  totalRecords,
  onPageChange,
  paginationItemsToDisplay = 5,
}: DataTablePaginationProps) => {
  const t = useTranslate();
  const { items, currentPage, totalPages } = usePagination({
    currentPage: requestedPage,
    paginationItemsToDisplay,
    totalPages: requestedTotalPages,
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
          <Trans
            ns="common"
            i18nKey="pageValue"
            values={{ v0: currentPage }}
            components={[<span key="page" className="text-foreground" />]}
          />
        ) : (
          t('common:valueRecords', { count: totalRecords })
        )}
      </p>
      <Pagination
        aria-label={t('common:listPagination')}
        className="mx-0 w-auto max-w-full"
      >
        <PaginationContent className="flex-wrap justify-end">
          <PaginationItem>
            <PaginationLink
              aria-disabled={!canPrevious}
              aria-label={t('common:previousPage')}
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              href={pageHref(currentPage - 1)}
              onClick={goToPage(currentPage - 1)}
              size="default"
            >
              <ChevronLeftIcon aria-hidden="true" />
              <span className="hidden sm:inline">{t('common:previous')}</span>
            </PaginationLink>
          </PaginationItem>
          {items.map((item, index) => (
            <PaginationItem
              key={item === 'ellipsis' ? `gap-${items[index - 1]}` : item}
            >
              {item === 'ellipsis' ? (
                <PaginationEllipsis />
              ) : (
                <PaginationLink
                  aria-label={`Trang ${item}`}
                  href={pageHref(item)}
                  isActive={item === currentPage}
                  size="sm"
                  onClick={goToPage(item)}
                >
                  {item}
                </PaginationLink>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationLink
              aria-disabled={!canNext}
              aria-label={t('common:nextPage')}
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              href={pageHref(currentPage + 1)}
              onClick={goToPage(currentPage + 1)}
              size="default"
            >
              <span className="hidden sm:inline">{t('common:next')}</span>
              <ChevronRightIcon aria-hidden="true" />
            </PaginationLink>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
};

export default DataTablePagination;
