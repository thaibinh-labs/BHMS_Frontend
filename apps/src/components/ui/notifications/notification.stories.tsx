import { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { Button } from '../button';

import { Notification, type NotificationProps } from './notification';

const NotificationPreview = ({
  notification,
  onDismiss,
}: NotificationProps) => {
  const [instance, setInstance] = useState(0);
  const [visible, setVisible] = useState(true);

  return (
    <div className="flex max-w-sm flex-col items-start gap-3">
      <Button
        onClick={() => {
          setInstance((current) => current + 1);
          setVisible(true);
        }}
      >
        Hiển thị thông báo
      </Button>
      {visible && (
        <Notification
          key={instance}
          notification={notification}
          onDismiss={(id) => {
            setVisible(false);
            onDismiss(id);
          }}
        />
      )}
    </div>
  );
};

const meta: Meta<typeof Notification> = {
  title: 'UI/Notifications',
  component: Notification,
  render: (args) => <NotificationPreview {...args} />,
  parameters: {
    controls: { expanded: true },
  },
};

export default meta;

type Story = StoryObj<typeof Notification>;

export const Info: Story = {
  args: {
    notification: {
      id: '1',
      type: 'info',
      title: 'Hello Info',
      message: 'This is info notification',
    },
    onDismiss: () => undefined,
  },
};

export const Success: Story = {
  args: {
    notification: {
      id: '1',
      type: 'success',
      title: 'Hello Success',
      message: 'This is success notification',
    },
    onDismiss: () => undefined,
  },
};

export const Warning: Story = {
  args: {
    notification: {
      id: '1',
      type: 'warning',
      title: 'Hello Warning',
      message: 'This is warning notification',
    },
    onDismiss: () => undefined,
  },
};

export const Error: Story = {
  args: {
    notification: {
      id: '1',
      type: 'error',
      title: 'Hello Error',
      message: 'This is error notification',
    },
    onDismiss: () => undefined,
  },
};
