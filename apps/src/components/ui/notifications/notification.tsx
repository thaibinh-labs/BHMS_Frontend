import { Info, CircleAlert, CircleX, CircleCheck, X } from 'lucide-react';
import * as React from 'react';

import {
  NOTIFICATION_DURATION,
  type Notification as NotificationData,
} from './notifications-store';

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

export type NotificationProps = {
  notification: NotificationData;
  onDismiss: (id: string) => void;
};

export const Notification = ({
  notification: { id, type, title, message },
  onDismiss,
}: NotificationProps) => {
  const card = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const progress = React.useRef<HTMLDivElement>(null);
  const origin = React.useRef<HTMLElement | null>(null);
  const remaining = React.useRef(NOTIFICATION_DURATION);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [hidden, setHidden] = React.useState(document.hidden);
  const [reducedMotion, setReducedMotion] = React.useState(
    () =>
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const paused = hovered || focused || hidden;

  React.useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const visibility = () => setHidden(document.hidden);
    const motion = () => setReducedMotion(media?.matches ?? false);
    document.addEventListener('visibilitychange', visibility);
    media?.addEventListener('change', motion);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      media?.removeEventListener('change', motion);
    };
  }, []);

  React.useEffect(() => {
    const line = progress.current;
    const initial = `scaleX(${remaining.current / NOTIFICATION_DURATION})`;
    if (line) line.style.transform = initial;
    if (paused) return;
    const started = performance.now();
    const animation = !reducedMotion
      ? line?.animate?.([{ transform: initial }, { transform: 'scaleX(0)' }], {
          duration: remaining.current,
          easing: 'linear',
          fill: 'forwards',
        })
      : undefined;
    const timer = window.setTimeout(() => onDismiss(id), remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(
        0,
        remaining.current - (performance.now() - started),
      );
      animation?.cancel();
      if (line)
        line.style.transform = `scaleX(${remaining.current / NOTIFICATION_DURATION})`;
    };
  }, [id, onDismiss, paused, reducedMotion]);

  const dismiss = () => {
    if (card.current?.contains(document.activeElement)) {
      const next = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          '[data-notification-close]',
        ),
      ).find((button) => !card.current?.contains(button));
      const fallback =
        origin.current?.isConnected &&
        !origin.current.matches(':disabled') &&
        origin.current !== document.body
          ? origin.current
          : document.querySelector<HTMLElement>('#main-content');
      (next ?? fallback)?.focus();
    }
    onDismiss(id);
  };
  const Icon = icons[type];
  return (
    <div
      ref={card}
      data-notification-id={id}
      data-notification-type={type}
      className="pointer-events-auto relative w-full overflow-hidden rounded-card border border-border bg-card shadow-raised"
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
          <p id={titleId} className="text-sm font-medium text-card-foreground">
            {title}
          </p>
          {message && (
            <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          )}
        </div>
        <button
          type="button"
          data-notification-close
          aria-label="Đóng thông báo"
          aria-describedby={titleId}
          className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={dismiss}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={progress}
        aria-hidden="true"
        data-notification-progress
        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left ${progressColors[type]}`}
      />
    </div>
  );
};
