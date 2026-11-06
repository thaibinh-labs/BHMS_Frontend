import type { Meta, StoryObj } from '@storybook/react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from './card';

const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
};

export default meta;

type Story = StoryObj<typeof Card>;

export const OperationalSurface: Story = {
  render: () => (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Thông tin khu trọ</CardTitle>
        <CardDescription>
          Surface trung tính dùng để nhóm nội dung liên quan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-body text-muted-foreground">
          Nội dung giữ phân cấp rõ ràng mà không cần thêm màu hoặc hiệu ứng.
        </p>
      </CardContent>
    </Card>
  ),
};
