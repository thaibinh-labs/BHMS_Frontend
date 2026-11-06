import type { Meta, StoryObj } from '@storybook/react';
import { CircleAlert, Info } from 'lucide-react';

import { Alert, AlertDescription, AlertTitle } from './alert';

const meta: Meta<typeof Alert> = {
  title: 'Components/Primitives/Alert',
  component: Alert,
};

export default meta;

type Story = StoryObj<typeof Alert>;

export const Information: Story = {
  render: () => (
    <Alert>
      <Info aria-hidden="true" />
      <AlertTitle>Thông tin vận hành</AlertTitle>
      <AlertDescription>Dữ liệu sẽ được cập nhật sau.</AlertDescription>
    </Alert>
  ),
};

export const Destructive: Story = {
  render: () => (
    <Alert variant="destructive">
      <CircleAlert aria-hidden="true" />
      <AlertTitle>Không thể hoàn tất yêu cầu</AlertTitle>
      <AlertDescription>Hãy thử lại sau.</AlertDescription>
    </Alert>
  ),
};
