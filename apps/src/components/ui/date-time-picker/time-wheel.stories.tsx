import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { WheelPickerWrapper } from '@/components/ui/wheel-picker';

import { TimeWheel } from './time-wheel';

const meta = {
  component: TimeWheel,
  title: 'UI/TimeWheel',
  args: {
    label: 'Giờ (24 giờ)',
    value: '12',
    count: 24,
    disabled: false,
    refreshKey: 'story',
    change: () => undefined,
  },
} satisfies Meta<typeof TimeWheel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Drum: Story = {
  render: function Example(args) {
    const [value, setValue] = useState(args.value);

    return (
      <WheelPickerWrapper className="w-20">
        <TimeWheel {...args} value={value} change={setValue} />
      </WheelPickerWrapper>
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const MidnightBoundary: Story = {
  ...Drum,
  args: { value: '00' },
};

export const MinuteBoundary: Story = {
  ...Drum,
  args: { label: 'Phút', count: 60, value: '59' },
};
