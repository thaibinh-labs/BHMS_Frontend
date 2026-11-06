import type { Meta, StoryObj } from '@storybook/react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';

const meta: Meta = { title: 'UI/Select' };

export default meta;

type Story = StoryObj;

export const FieldStates: Story = {
  render: () => (
    <div className="grid max-w-md gap-form">
      <Select>
        <SelectTrigger aria-label="Trạng thái phòng">
          <SelectValue placeholder="Chọn trạng thái phòng" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="available">Trống</SelectItem>
          <SelectItem value="occupied">Đang có người ở</SelectItem>
          <SelectItem value="inactive">Ngưng cho thuê</SelectItem>
        </SelectContent>
      </Select>
      <Select disabled>
        <SelectTrigger aria-label="Phạm vi khu trọ">
          <SelectValue placeholder="Chưa có phạm vi khả dụng" />
        </SelectTrigger>
      </Select>
    </div>
  ),
};
