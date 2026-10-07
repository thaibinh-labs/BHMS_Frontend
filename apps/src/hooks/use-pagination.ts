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

    if (normalizedTotalPages <= visiblePageCount) {
      return {
        pages: range(1, normalizedTotalPages),
        showLeftEllipsis: false,
        showRightEllipsis: false,
      };
    }

    const middlePageCount = visiblePageCount - 2;
    const currentNearStart = normalizedCurrentPage <= middlePageCount;
    const currentNearEnd =
      normalizedCurrentPage >= normalizedTotalPages - middlePageCount + 1;

    if (currentNearStart) {
      return {
        pages: [...range(2, middlePageCount + 1), normalizedTotalPages],
        showLeftEllipsis: false,
        showRightEllipsis: true,
      };
    }

    if (currentNearEnd) {
      return {
        pages: [
          1,
          ...range(
            normalizedTotalPages - middlePageCount,
            normalizedTotalPages - 1,
          ),
        ],
        showLeftEllipsis: true,
        showRightEllipsis: false,
      };
    }

    return {
      pages: [
        1,
        ...range(
          normalizedCurrentPage - Math.floor(middlePageCount / 2),
          normalizedCurrentPage + Math.ceil(middlePageCount / 2) - 1,
        ),
        normalizedTotalPages,
      ],
      showLeftEllipsis: true,
      showRightEllipsis: true,
    };
  }, [currentPage, paginationItemsToDisplay, totalPages]);
