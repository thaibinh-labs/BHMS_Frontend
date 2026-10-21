import { renderHook } from '@testing-library/react';

import { usePagination } from '../use-pagination';

test.each([
  { currentPage: 1, totalPages: 1, expected: [1] },
  { currentPage: 3, totalPages: 5, expected: [1, 2, 3, 4, 5] },
  { currentPage: 1, totalPages: 6, expected: [1, 2, 3, 4, 'ellipsis', 6] },
  { currentPage: 1, totalPages: 10, expected: [1, 2, 3, 4, 'ellipsis', 10] },
  { currentPage: 3, totalPages: 10, expected: [1, 2, 3, 4, 'ellipsis', 10] },
  {
    currentPage: 5,
    totalPages: 10,
    expected: [1, 'ellipsis', 4, 5, 6, 'ellipsis', 10],
  },
  { currentPage: 8, totalPages: 10, expected: [1, 'ellipsis', 7, 8, 9, 10] },
  { currentPage: 10, totalPages: 10, expected: [1, 'ellipsis', 7, 8, 9, 10] },
  { currentPage: 0, totalPages: 0, expected: [1] },
  { currentPage: -3, totalPages: 10, expected: [1, 2, 3, 4, 'ellipsis', 10] },
  { currentPage: 99, totalPages: 10, expected: [1, 'ellipsis', 7, 8, 9, 10] },
  {
    currentPage: 5,
    totalPages: 10,
    paginationItemsToDisplay: 1,
    expected: [1, 'ellipsis', 5, 'ellipsis', 10],
  },
  {
    currentPage: 6,
    totalPages: 12,
    paginationItemsToDisplay: 6,
    expected: [1, 'ellipsis', 4, 5, 6, 7, 'ellipsis', 12],
  },
  {
    currentPage: 5,
    totalPages: 7,
    paginationItemsToDisplay: 7,
    expected: [1, 2, 3, 4, 5, 6, 7],
  },
])(
  'orders pages and gaps for $currentPage/$totalPages with display count $paginationItemsToDisplay',
  ({ expected, ...options }) => {
    const { result } = renderHook(() => usePagination(options));
    expect(result.current.items).toEqual(expected);
  },
);

test('updates the sequence when page, total, or display count changes', () => {
  const { result, rerender } = renderHook((options) => usePagination(options), {
    initialProps: {
      currentPage: 1,
      totalPages: 10,
      paginationItemsToDisplay: 5,
    },
  });
  rerender({ currentPage: 10, totalPages: 10, paginationItemsToDisplay: 5 });
  expect(result.current.items).toEqual([1, 'ellipsis', 7, 8, 9, 10]);
  rerender({ currentPage: 10, totalPages: 3, paginationItemsToDisplay: 5 });
  expect(result.current).toEqual({
    currentPage: 3,
    totalPages: 3,
    items: [1, 2, 3],
  });
  rerender({ currentPage: 3, totalPages: 10, paginationItemsToDisplay: 3 });
  expect(result.current.items).toEqual([1, 'ellipsis', 3, 'ellipsis', 10]);
});
