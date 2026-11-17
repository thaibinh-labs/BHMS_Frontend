import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { DatePicker, DateTimePicker } from './date-time-picker';

const meta = {
  component: DateTimePicker,
  title: 'UI/DateTimePicker',
  args: {
    label: 'Từ thời điểm',
    name: 'from',
    value: '2026-10-23T09:30',
    onValueChange: () => undefined,
  },
} satisfies Meta<typeof DateTimePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Example(args) {
    const [value, setValue] = useState(args.value);

    return (
      <div className="max-w-sm">
        <DateTimePicker {...args} value={value} onValueChange={setValue} />
      </div>
    );
  },
};

export const Error: Story = {
  args: { value: '', error: 'Cần nhập cả hai mốc thời gian.' },
};

export const Disabled: Story = { args: { disabled: true } };

export const DateOnly: Story = {
  render: function Example() {
    const [value, setValue] = useState('1999-04-01');

    return (
      <div className="max-w-sm">
        <DatePicker
          label="Ngày sinh"
          name="dateOfBirth"
          value={value}
          max="2026-11-16"
          onValueChange={setValue}
        />
      </div>
    );
  },
};
