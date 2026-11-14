import { Info, CircleAlert, CircleX, CircleCheck, X } from 'lucide-react';
import * as React from 'react';

import { useTranslate } from '@/lib/i18n/instance';

import type { Notification as NotificationData } from './notifications-store';
import { useDocumentVisibility } from './use-document-visibility';
import { useNotificationLifetime } from './use-notification-lifetime';

const NOTIFICATION_EXIT_DURATION = 160;

const icons = {
  info: Info,
  success: CircleCheck,
  warning: CircleAlert,
  error: CircleX,
};

const colors = {
  info: 'text-information',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive-text',
};

const progressColors = {
  info: 'bg-information',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-destructive',
};

type NotificationPhase = 'entering' | 'visible' | 'exiting' | 'dismissed';
export type NotificationProps = {
  notification: NotificationData;
  onDismiss: (id: string) => void;
};

export const Notification = ({
  notification: { id, type, title, message },
  onDismiss,
}: NotificationProps) => {
  const t = useTranslate();

  const card = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const origin = React.useRef<HTMLElement | null>(null);
  const onDismissRef = React.useRef(onDismiss);
  const phaseRef = React.useRef<NotificationPhase>('entering');
  const exitTimer = React.useRef<number | undefined>();
  const cancelLifetimeRef = React.useRef<() => void>(() => undefined);
  const [phase, setPhase] = React.useState<NotificationPhase>('entering');
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const hidden = useDocumentVisibility();

  const paused = hovered || focused || hidden;

  React.useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const transitionTo = React.useCallback((next: NotificationPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);
  const finishDismiss = React.useCallback(() => {
    if (phaseRef.current !== 'exiting') return;
    phaseRef.current = 'dismissed';
    setPhase('dismissed');

    if (exitTimer.current !== undefined) {
      window.clearTimeout(exitTimer.current);
      exitTimer.current = undefined;
    }

    onDismissRef.current(id);
  }, [id]);
  const dismiss = React.useCallback(() => {
    if (phaseRef.current === 'exiting' || phaseRef.current === 'dismissed')
      return;
    cancelLifetimeRef.current();
    transitionTo('exiting');

    if (card.current?.contains(document.activeElement)) {
      const next = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          '[data-notification-close]',
        ),
      ).find((button) => {
        if (button.disabled) return false;
        const owner = button.closest<HTMLElement>('[data-notification-id]');

        return (
          !card.current?.contains(button) &&
          owner?.dataset.notificationPhase !== 'exiting' &&
          owner?.dataset.notificationPhase !== 'dismissed'
        );
      });
      const fallback =
        origin.current?.isConnected &&
        !origin.current.matches(':disabled') &&
        origin.current !== document.body
          ? origin.current
          : document.querySelector<HTMLElement>('#main-content');
      (next ?? fallback)?.focus();
    }

    const reducedMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    exitTimer.current = window.setTimeout(
      finishDismiss,
      reducedMotion ? 0 : NOTIFICATION_EXIT_DURATION,
    );
  }, [finishDismiss, transitionTo]);
  const { cancel, progressRef } = useNotificationLifetime({
    enabled: phase === 'entering' || phase === 'visible',
    onExpire: dismiss,
    paused,
  });

  cancelLifetimeRef.current = cancel;

  React.useEffect(
    () => () => {
      if (exitTimer.current !== undefined)
        window.clearTimeout(exitTimer.current);
    },
    [],
  );

  const Icon = icons[type];
  const exiting = phase === 'exiting' || phase === 'dismissed';

  React.useLayoutEffect(() => {
    if (exiting) card.current?.setAttribute('inert', '');
    else card.current?.removeAttribute('inert');
  }, [exiting]);

  return (
    <div
      ref={card}
      data-notification-id={id}
      data-notification-type={type}
      data-notification-phase={phase}
      aria-hidden={exiting}
      className="pointer-events-auto relative w-full overflow-hidden rounded-card border border-border bg-card shadow-raised"
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (
          event.animationName === 'notification-enter' &&
          phaseRef.current === 'entering'
        )
          transitionTo('visible');
        if (
          event.animationName === 'notification-exit' &&
          phaseRef.current === 'exiting'
        )
          finishDismiss();
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          origin.current =
            event.relatedTarget instanceof HTMLElement
              ? event.relatedTarget
              : null;
        setFocused(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      }}
    >
      <div className="flex items-start gap-3 p-4">
        <Icon
          className={`mt-1 size-5 shrink-0 ${colors[type]}`}
          aria-hidden="true"
        />
        <div
          className="min-w-0 flex-1 break-words"
          role={type === 'error' || type === 'warning' ? 'alert' : 'status'}
          aria-live={
            type === 'error' || type === 'warning' ? 'assertive' : 'polite'
          }
          aria-atomic="true"
        >
          <p
            id={titleId}
            className="text-body font-medium text-card-foreground"
          >
            {title}
          </p>
          {message && (
            <p className="mt-1 text-body text-muted-foreground">{message}</p>
          )}
        </div>
        <button
          type="button"
          data-notification-close
          aria-label={t('common:dismissNotification')}
          aria-describedby={titleId}
          tabIndex={exiting ? -1 : undefined}
          className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={dismiss}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={progressRef}
        aria-hidden="true"
        data-notification-progress
        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left ${progressColors[type]}`}
      />
    </div>
  );
};
