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

test('aligns the header and the cells of an amount column to the end', () => {
  view(
    <DataTable
      data={[{ id: 'one', code: '1.000 ₫' }]}
      columns={[{ ...columns[0]!, header: 'Số tiền', align: 'end' }]}
      getRowId={(row) => row.id}
    />,
  );
  expect(screen.getByRole('columnheader', { name: 'Số tiền' })).toHaveClass(
    'text-right',
  );
  expect(screen.getByRole('cell', { name: '1.000 ₫' })).toHaveClass(
    'text-right',
    'tabular-nums',
  );
});

test('falls back to the empty state instead of an empty table', () => {
  view(<DataTable data={[]} columns={columns} getRowId={(row) => row.id} />);
  expect(screen.getByText('Chưa có dữ liệu')).toBeInTheDocument();
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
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

test('counts the pages from the record count when the pages are not given', async () => {
  const onPageChange = vi.fn();

  view(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={columns}
      getRowId={(row) => row.id}
      onPageChange={onPageChange}
      pagination={{ page: 2, pageSize: 20, totalRecords: 41 }}
    />,
  );

  await userEvent.click(screen.getByRole('link', { name: 'Trang sau' }));

  expect(onPageChange).toHaveBeenCalledWith(3);
  expect(screen.queryByRole('link', { name: '4' })).not.toBeInTheDocument();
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
