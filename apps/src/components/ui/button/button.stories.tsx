import { Meta, StoryObj } from '@storybook/react';

import { Button } from './button';

const meta: Meta<typeof Button> = {
  title: 'UI/Button',
  component: Button,
};

export default meta;

type Story = StoryObj<typeof Button>;

export const Default: Story = {
  args: {
    children: 'Button',
    variant: 'default',
  },
};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-toolbar">
      <Button>Primary action</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Low emphasis</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
};

export const InteractionStates: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-toolbar">
      <Button>Ready</Button>
      <Button disabled>Disabled</Button>
      <Button isLoading>Saving</Button>
      <Button size="sm">Compact action</Button>
      <Button size="icon" aria-label="Open menu">
        ⋯
      </Button>
    </div>
  ),
};
