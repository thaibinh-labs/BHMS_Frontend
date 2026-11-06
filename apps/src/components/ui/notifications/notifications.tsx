import { createPortal } from 'react-dom';

import { useTranslate } from '@/lib/i18n/instance';

import { Notification } from './notification';
import { useNotifications } from './notifications-store';

export const Notifications = () => {
  const t = useTranslate();
  const notifications = useNotifications((state) => state.notifications);
  const dismissNotification = useNotifications(
    (state) => state.dismissNotification,
  );

  return createPortal(
    <section
      aria-label={t('common:notifications')}
      data-notification-viewport
      className="pointer-events-none fixed right-4 top-4 z-notification flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3 sm:right-6 sm:top-6"
    >
      {notifications.map((notification) => (
        <Notification
          key={notification.id}
          notification={notification}
          onDismiss={dismissNotification}
        />
      ))}
    </section>,
    document.body,
  );
};
