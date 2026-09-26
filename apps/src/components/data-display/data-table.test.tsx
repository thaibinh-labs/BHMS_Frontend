import { render, screen, userEvent } from '@/testing/test-utils';

import { DataTable } from './data-table';

type Row = { id: string; code: string };
const columns = [{ id: 'code', header: 'Mã', cell: (row: Row) => row.code }];

test('renders server-driven rows without business filtering', () => {
  render(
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
  const { rerender } = render(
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

  render(
    <DataTable
      data={[{ id: 'one', code: 'P-101' }]}
      columns={columns}
      getRowId={(row) => row.id}
      onPageChange={onPageChange}
      pagination={{ page: 2, pageSize: 1, totalPages: 3 }}
    />,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Trang trước' }));
  await userEvent.click(screen.getByRole('button', { name: 'Trang sau' }));

  expect(onPageChange).toHaveBeenNthCalledWith(1, 1);
  expect(onPageChange).toHaveBeenNthCalledWith(2, 3);
});
