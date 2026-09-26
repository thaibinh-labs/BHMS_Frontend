import type { Meta, StoryObj } from '@storybook/react';

import { Avatar, AvatarFallback } from './avatar';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Primitives/Avatar',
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
