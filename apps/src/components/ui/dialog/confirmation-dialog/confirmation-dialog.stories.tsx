import { Meta, StoryObj } from '@storybook/react';

import { Button } from '@/components/ui/button';

import { ConfirmationDialog } from './confirmation-dialog';

const meta: Meta<typeof ConfirmationDialog> = {
  title: 'UI/Confirmation dialog',
  component: ConfirmationDialog,
};

export default meta;

type Story = StoryObj<typeof ConfirmationDialog>;

export const Danger: Story = {
  args: {
    icon: 'danger',
    title: 'Confirmation',
    body: 'Hello World',
    confirmButton: <Button variant="destructive">Confirm</Button>,
    triggerButton: <Button>Open</Button>,
  },
};

export const Info: Story = {
  args: {
    icon: 'info',
    title: 'Confirmation',
    body: 'Hello World',
    confirmButton: <Button>Confirm</Button>,
    triggerButton: <Button>Open</Button>,
  },
};

export const WithoutBody: Story = {
  args: { ...Danger.args, body: '' },
};

export const LongContent: Story = {
  args: {
    ...Danger.args,
    title: `Confirm the operation for ${'LongAffectedItem'.repeat(12)}`,
    body: `Review the affected item and its consequences before continuing. ${'LongExplanation'.repeat(35)}`,
    confirmButton: (
      <Button variant="destructive">
        Confirm operation for the selected affected item
      </Button>
    ),
  },
};
