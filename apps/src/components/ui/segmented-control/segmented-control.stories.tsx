import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';

import { SegmentedControl } from './segmented-control';

const meta: Meta<typeof SegmentedControl> = {
  title: 'UI/SegmentedControl',
  component: SegmentedControl,
};

export default meta;

type Story = StoryObj<typeof SegmentedControl>;

const Example = () => {
  const [value, setValue] = React.useState<'arrears' | 'prepaid'>('arrears');

  return (
    <SegmentedControl
      legend="Thời điểm thu"
      name="timing"
      value={value}
      onChange={setValue}
      hint={
        value === 'arrears'
          ? 'Chốt ở kỳ điện nước cuối tháng, thu trên hóa đơn tháng sau.'
          : 'Thu trên hóa đơn đầu tháng, cùng tiền phòng.'
      }
      options={[
        { value: 'arrears', label: 'Thu sau' },
        { value: 'prepaid', label: 'Thu trước' },
      ]}
    />
  );
};

export const Default: Story = { render: () => <Example /> };

export const WithAnInactiveOption: Story = {
  render: () => (
    <SegmentedControl
      legend="Loại"
      name="category"
      value="water"
      onChange={() => undefined}
      options={[
        {
          value: 'electricity',
          label: 'Điện',
          disabledReason: 'Khu trọ đã có dịch vụ điện.',
        },
        { value: 'water', label: 'Nước' },
        { value: 'other', label: 'Dịch vụ khác' },
      ]}
    />
  ),
};
