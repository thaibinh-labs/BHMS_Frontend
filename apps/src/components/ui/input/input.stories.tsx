import type { Meta, StoryObj } from '@storybook/react';

import { Input } from './input';

const meta: Meta<typeof Input> = {
  title: 'UI/Input',
  component: Input,
};

export default meta;

type Story = StoryObj<typeof Input>;

export const FieldStates: Story = {
  render: () => (
    <div className="grid max-w-md gap-form">
      <Input aria-label="Tên khu trọ" placeholder="Tên khu trọ" />
      <Input aria-label="Mã khu trọ" defaultValue="KTR-001" />
      <Input
        aria-label="Địa chỉ email"
        aria-describedby="email-error"
        aria-invalid="true"
        defaultValue="email-khong-hop-le"
      />
      <p
        className="text-label text-destructive-text"
        id="email-error"
        role="alert"
      >
        Nhập địa chỉ email hợp lệ.
      </p>
      <Input
        aria-label="Không khả dụng"
        disabled
        placeholder="Không khả dụng"
      />
    </div>
  ),
};
