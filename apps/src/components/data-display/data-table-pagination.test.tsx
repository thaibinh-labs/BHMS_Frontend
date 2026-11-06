import { fireEvent, within } from '@testing-library/react';

import { screen, userEvent, view } from '@/testing/test-utils';

import { DataTablePagination } from './data-table-pagination';

test.each([
  {
    page: 1,
    expected: [
      'Trang 1',
      'Trang 2',
      'Trang 3',
      'Trang 4',
      'ellipsis',
      'Trang 10',
    ],
  },
  {
    page: 5,
    expected: [
      'Trang 1',
      'ellipsis',
      'Trang 4',
      'Trang 5',
      'Trang 6',
      'ellipsis',
      'Trang 10',
    ],
  },
  {
    page: 10,
    expected: [
      'Trang 1',
      'ellipsis',
      'Trang 7',
      'Trang 8',
      'Trang 9',
      'Trang 10',
    ],
  },
])(
  'renders page $page in order with exactly one current page',
  ({ page, expected }) => {
    view(
      <DataTablePagination
        currentPage={page}
        totalPages={10}
        totalRecords={200}
      />,
    );
    const navigation = screen.getByRole('navigation', {
      name: 'Phân trang danh sách',
    });
    const items = within(navigation).getAllByRole('listitem').slice(1, -1);
    expect(
      items.map(
        (item) =>
          within(item).queryByRole('link')?.getAttribute('aria-label') ??
          'ellipsis',
      ),
    ).toEqual(expected);
    expect(
      within(navigation).getByRole('link', { current: 'page' }),
    ).toHaveAccessibleName(`Trang ${page}`);
    expect(
      within(navigation).getAllByRole('link', { current: 'page' }),
    ).toHaveLength(1);
    expect(screen.getByText('200 bản ghi')).toBeInTheDocument();
  },
);

test('small totals have all pages without ellipses', () => {
  view(<DataTablePagination currentPage={3} totalPages={5} />);
  expect(screen.getAllByRole('link', { name: /^Trang \d+$/ })).toHaveLength(5);
  expect(screen.queryByText('More pages')).not.toBeInTheDocument();
});

test('keyboard navigation delegates changes without navigating to page hashes or resubmitting the current page', async () => {
  const onPageChange = vi.fn();
  const originalHash = window.location.hash;
  view(
    <DataTablePagination
      currentPage={1}
      totalPages={10}
      onPageChange={onPageChange}
    />,
  );
  await userEvent.tab();
  expect(screen.getByRole('link', { name: 'Trang trước' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  await userEvent.tab();
  expect(screen.getByRole('link', { name: 'Trang 1' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onPageChange).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(screen.getByRole('link', { name: 'Trang 2' })).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(onPageChange).toHaveBeenCalledTimes(1);
  expect(onPageChange).toHaveBeenCalledWith(2);
  expect(window.location.hash).toBe(originalHash);
});

test.each([1, 10])(
  'boundary controls at page %s reject invalid navigation',
  async (page) => {
    const onPageChange = vi.fn();
    view(
      <DataTablePagination
        currentPage={page}
        totalPages={10}
        onPageChange={onPageChange}
      />,
    );
    const disabled = screen.getByRole('link', {
      name: page === 1 ? 'Trang trước' : 'Trang sau',
    });
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(disabled);
    await userEvent.click(screen.getByRole('link', { name: `Trang ${page}` }));
    expect(onPageChange).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('link', {
        name: page === 1 ? 'Trang sau' : 'Trang trước',
      }),
    );
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange).toHaveBeenCalledWith(page === 1 ? 2 : 9);
  },
);

test('normalizes empty pagination consistently for labels, current page, and callbacks', () => {
  const onPageChange = vi.fn();
  view(
    <DataTablePagination
      currentPage={0}
      totalPages={0}
      onPageChange={onPageChange}
    />,
  );
  expect(screen.getByText('Trang')).toHaveTextContent('Trang 1');
  expect(screen.getByRole('link', { current: 'page' })).toHaveAccessibleName(
    'Trang 1',
  );

  for (const name of ['Trang trước', 'Trang sau']) {
    const control = screen.getByRole('link', { name });
    expect(control).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(control);
  }

  expect(onPageChange).not.toHaveBeenCalled();
});
