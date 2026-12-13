import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { Input } from '@/components/ui/input';

import { DataTable } from './data-table';
import { FilterBar } from './filter-bar';
import { FilterField } from './filter-field';
import { FilterSelect } from './filter-select';
import { StatusBadge } from './status-badge';
import { TableDetailLink } from './table-detail-link';

const rows = [
  { id: 'room-101', code: 'P-101', name: 'Phòng 101', status: 'Sẵn sàng' },
  { id: 'room-102', code: 'P-102', name: 'Phòng 102', status: 'Đang sử dụng' },
];

const meta: Meta = { title: 'Data display/DataTable' };
export default meta;

type Story = StoryObj;

const OperationalListDemo = () => {
  const [code, setCode] = useState('');

  return (
    <div className="space-y-4 p-6">
      <FilterBar
        label="Tìm phòng"
        onSubmit={() => undefined}
        filtered={code !== ''}
        onClear={() => setCode('')}
        advanced={
          <FilterField label="Ghi chú">
            <Input />
          </FilterField>
        }
      >
        <FilterField label="Mã phòng">
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </FilterField>
        <FilterSelect
          label="Trạng thái"
          value=""
          anyLabel="Tất cả"
          options={[{ value: 'available', label: 'Sẵn sàng' }]}
          onChange={() => undefined}
        />
      </FilterBar>
      <DataTable
        label="Danh sách mẫu"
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
        rowActions={(row) => (
          <TableDetailLink
            to={`/app/rooms/${row.id}`}
            label={`Xem phòng ${row.code}`}
          />
        )}
      />
    </div>
  );
};

export const OperationalList: Story = {
  render: () => <OperationalListDemo />,
};

export const PaginationBoundaries: Story = {
  render: function PaginationExample() {
    const [page, setPage] = useState(1);

    return (
      <div className="p-6">
        <DataTable
          label="Danh sách phân trang"
          data={rows}
          getRowId={(row) => row.id}
          columns={[
            { id: 'code', header: 'Mã phòng', cell: (row) => row.code },
            { id: 'name', header: 'Tên phòng', cell: (row) => row.name },
          ]}
          pagination={{ page, pageSize: 20, totalPages: 10, totalRecords: 200 }}
          onPageChange={setPage}
        />
      </div>
    );
  },
};

export const StatusTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2 p-6">
      <StatusBadge label="Sẵn sàng" tone="success" />
      <StatusBadge label="Chờ xử lý" tone="warning" />
      <StatusBadge label="Đang dùng" tone="information" />
      <StatusBadge label="Không hoạt động" tone="secondary" />
    </div>
  ),
};
