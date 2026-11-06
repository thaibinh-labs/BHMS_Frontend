import * as React from 'react';

type UsePaginationOptions = {
  currentPage: number;
  totalPages: number;
  paginationItemsToDisplay?: number;
};

const range = (start: number, end: number) =>
  Array.from(
    { length: Math.max(0, end - start + 1) },
    (_, index) => start + index,
  );

type PaginationItem = number | 'ellipsis';

export const usePagination = ({
  currentPage,
  totalPages,
  paginationItemsToDisplay = 5,
}: UsePaginationOptions) =>
  React.useMemo(() => {
    const normalizedTotalPages = Math.max(1, totalPages);
    const normalizedCurrentPage = Math.min(
      Math.max(1, currentPage),
      normalizedTotalPages,
    );
    const visiblePageCount = Math.max(3, paginationItemsToDisplay);

    const middlePageCount = visiblePageCount - 2;
    const start = Math.min(
      Math.max(2, normalizedCurrentPage - Math.floor(middlePageCount / 2)),
      normalizedTotalPages - middlePageCount,
    );
    const pages =
      normalizedTotalPages <= visiblePageCount
        ? range(1, normalizedTotalPages)
        : [
            1,
            ...range(start, start + middlePageCount - 1),
            normalizedTotalPages,
          ];
    const items: PaginationItem[] = [];

    for (const page of pages) {
      const previous = items[items.length - 1];
      if (typeof previous === 'number' && page - previous > 1)
        items.push('ellipsis');
      items.push(page);
    }

    return {
      items,
      currentPage: normalizedCurrentPage,
      totalPages: normalizedTotalPages,
    };
  }, [currentPage, paginationItemsToDisplay, totalPages]);
