import { Meta, StoryObj } from '@storybook/react';

import { Table } from './table';

const meta: Meta<typeof Table> = { component: Table };
export default meta;

type RecordRow = {
  id: string;
  createdAt: number;
  code: string;
  label: string;
  status: string;
};

type Story = StoryObj<typeof Table<RecordRow>>;

const data: RecordRow[] = [
  {
    id: '1',
    createdAt: Date.now(),
    code: 'EX-001',
    label: 'Example record A',
    status: 'Active',
  },
  {
    id: '2',
    createdAt: Date.now(),
    code: 'EX-002',
    label: 'Example record B',
    status: 'Pending',
  },
];

export const Default: Story = {
  args: {
    data,
    columns: [
      { title: 'Code', field: 'code' },
      { title: 'Label', field: 'label' },
      { title: 'Status', field: 'status' },
    ],
  },
};
