import type { Meta, StoryObj } from '@storybook/react';

import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

const meta: Meta = { title: 'Primitives/Table' };
export default meta;
type Story = StoryObj;
export const VisualBase: Story = {
  render: () => (
    <TableElement>
      <TableHeader>
        <TableRow>
          <TableHead>Mã phòng</TableHead>
          <TableHead>Trạng thái</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>P-101</TableCell>
          <TableCell>Sẵn sàng</TableCell>
        </TableRow>
      </TableBody>
    </TableElement>
  ),
};
