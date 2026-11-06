import type { Meta, StoryObj } from '@storybook/react';

import { Avatar, AvatarFallback } from './avatar';

const meta: Meta<typeof Avatar> = {
  title: 'UI/Avatar',
  component: Avatar,
};

export default meta;

type Story = StoryObj<typeof Avatar>;

export const Initials: Story = {
  render: () => (
    <Avatar aria-label="Nguyễn Văn An">
      <AvatarFallback>NA</AvatarFallback>
    </Avatar>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-form">
      <Avatar size="sm" aria-label="Nguyễn Văn An">
        <AvatarFallback>NA</AvatarFallback>
      </Avatar>
      <Avatar size="md" aria-label="Nguyễn Văn An">
        <AvatarFallback>NA</AvatarFallback>
      </Avatar>
      <Avatar size="lg" aria-label="Nguyễn Văn An">
        <AvatarFallback>NA</AvatarFallback>
      </Avatar>
    </div>
  ),
};
