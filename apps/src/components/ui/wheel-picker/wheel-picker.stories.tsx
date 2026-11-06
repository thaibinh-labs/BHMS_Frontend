import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { WheelPicker, WheelPickerWrapper } from './wheel-picker';

const options = [
  { value: 'morning', label: 'Buổi sáng' },
  { value: 'noon', label: 'Buổi trưa' },
  { value: 'afternoon', label: 'Buổi chiều' },
  { value: 'evening', label: 'Buổi tối' },
];

const meta = {
  title: 'UI/WheelPicker',
  component: WheelPicker,
  args: {
    label: 'Thời gian',
    value: 'morning',
    options,
    onValueChange: () => undefined,
  },
  decorators: [
    (Story) => (
      <WheelPickerWrapper className="w-56">
        <Story />
      </WheelPickerWrapper>
    ),
  ],
} satisfies Meta<typeof WheelPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Bounded: Story = {
  render: function Example(args) {
    const [value, setValue] = useState(args.value);

    return <WheelPicker {...args} value={value} onValueChange={setValue} />;
  },
};

export const Looping: Story = { ...Bounded, args: { infinite: true } };
export const Disabled: Story = { args: { disabled: true } };

export const Error: Story = {
  args: { error: 'Vui lòng chọn thời gian phù hợp.' },
};
