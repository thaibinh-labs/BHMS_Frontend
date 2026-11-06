import type { Meta, StoryObj } from '@storybook/react';

import { Badge } from './badge';

const meta: Meta<typeof Badge> = {
  title: 'UI/Badge',
  component: Badge,
};

export default meta;

type Story = StoryObj<typeof Badge>;

export const SemanticVariants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-toolbar">
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="success">Hoạt động</Badge>
      <Badge variant="warning">Chờ xử lý</Badge>
      <Badge variant="information">Thông tin</Badge>
      <Badge variant="destructive">Cần chú ý</Badge>
    </div>
  ),
};
