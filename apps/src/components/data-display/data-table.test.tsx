import { fireEvent } from '@testing-library/react';

import { view, screen, userEvent } from '@/testing/test-utils';

import { DataTable } from './data-table';

type Row = { id: string; code: string };

const columns = [{ id: 'code', header: 'Mã', cell: (row: Row) => row.code }];

test('renders server-driven rows without business filtering', () => {
  view(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={columns}
      getRowId={(row) => row.id}
      pagination={{ page: 1, pageSize: 10, totalPages: 1, totalRecords: 1 }}
    />,
  );
  expect(screen.getByText('P-101')).toBeInTheDocument();
  expect(screen.getByText('1 bản ghi')).toBeInTheDocument();
});

test('renders distinct standard state surfaces', () => {
  const { rerender } = view(
    <DataTable
      data={[]}
      columns={columns}
      getRowId={(row) => row.id}
      state="empty"
    />,
  );
  expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument();
  rerender(
    <DataTable
      data={[]}
      columns={columns}
      getRowId={(row) => row.id}
      state="forbidden"
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Không có quyền truy cập',
  );
});

test('delegates pagination decisions to its consumer', async () => {
  const onPageChange = vi.fn();

  view(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={columns}
      getRowId={(row) => row.id}
      onPageChange={onPageChange}
      pagination={{ page: 2, pageSize: 1, totalPages: 3 }}
    />,
  );

  await userEvent.click(screen.getByRole('link', { name: 'Trang trước' }));
  await userEvent.click(screen.getByRole('link', { name: 'Trang sau' }));

  expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
  expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
});

test('row activation is opt-in and leaves nested controls independent', async () => {
  const onRowClick = vi.fn();
  view(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={[
        ...columns,
        {
          id: 'control',
          header: 'Chọn',
          cell: () => <input type="checkbox" aria-label="Chọn hàng" />,
        },
      ]}
      getRowId={(row) => row.id}
      onRowClick={onRowClick}
      rowActions={() => <button type="button">Mở chi tiết</button>}
    />,
  );
  await userEvent.click(screen.getByText('P-101'));
  expect(onRowClick).toHaveBeenCalledTimes(1);
  expect(onRowClick.mock.calls[0][0]).toEqual({ id: 'one', code: 'P-101' });
  await userEvent.click(screen.getByRole('checkbox', { name: 'Chọn hàng' }));
  await userEvent.click(screen.getByRole('button', { name: 'Mở chi tiết' }));
  expect(onRowClick).toHaveBeenCalledTimes(1);
});

test('row activation preserves text selection and ignores modified or cancelled clicks', () => {
  const onRowClick = vi.fn();
  view(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={columns}
      getRowId={(row) => row.id}
      onRowClick={onRowClick}
    />,
  );
  const cell = screen.getByText('P-101');

  for (const modifiers of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
  ]) {
    fireEvent.click(cell, modifiers);
  }

  expect(onRowClick).not.toHaveBeenCalled();
  const cancelled = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
  });
  cancelled.preventDefault();
  fireEvent(cell, cancelled);
  expect(onRowClick).not.toHaveBeenCalled();
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  const range = document.createRange();
  range.selectNodeContents(cell);
  selection.addRange(range);
  expect(selection.toString()).toBe('P-101');
  fireEvent.click(cell);
  selection.removeAllRanges();
  expect(onRowClick).not.toHaveBeenCalled();
});
