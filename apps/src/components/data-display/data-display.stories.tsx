import type { Meta, StoryObj } from '@storybook/react';
import { MemoryRouter } from 'react-router';

import { Button } from '@/components/ui/button';

import { DataTable } from './data-table';
import { OperationalFilters } from './operational-filters';
import { StatusBadge } from './status-badge';
const rows = [
  { id: 'room-101', code: 'P-101', name: 'Phòng 101', status: 'Sẵn sàng' },
  { id: 'room-102', code: 'P-102', name: 'Phòng 102', status: 'Đang sử dụng' },
];
const meta: Meta = { title: 'Foundation/B5 data display' };
export default meta;
type Story = StoryObj;
export const OperationalList: Story = {
  render: () => (
    <div className="space-y-4 p-6">
      <OperationalFilters
        keyword
        propertyOptions={[{ value: 'property-a', label: 'Khu trọ A' }]}
        statusOptions={[{ value: 'available', label: 'Sẵn sàng' }]}
        dateRange
      />
      <DataTable
        data={rows}
        getRowId={(row) => row.id}
        columns={[
          { id: 'code', header: 'Mã phòng', cell: (row) => row.code },
          { id: 'name', header: 'Tên phòng', cell: (row) => row.name },
          {
            id: 'status',
            header: 'Trạng thái',
            cell: (row) => (
              <StatusBadge
                label={row.status}
                tone={row.status === 'Sẵn sàng' ? 'success' : 'information'}
              />
            ),
          },
        ]}
        pagination={{ page: 1, pageSize: 10, totalRecords: 2, totalPages: 1 }}
        rowActions={() => (
          <Button size="sm" variant="ghost">
            Xem
          </Button>
        )}
      />
    </div>
  ),
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Story />
      </MemoryRouter>
    ),
  ],
};
export const DataStates: Story = {
  render: () => (
    <div className="grid gap-4 p-6">
      <DataTable data={[]} columns={[]} getRowId={() => ''} state="loading" />
      <DataTable data={[]} columns={[]} getRowId={() => ''} state="empty" />
      <DataTable data={[]} columns={[]} getRowId={() => ''} state="error" />
      <DataTable data={[]} columns={[]} getRowId={() => ''} state="forbidden" />
    </div>
  ),
};
