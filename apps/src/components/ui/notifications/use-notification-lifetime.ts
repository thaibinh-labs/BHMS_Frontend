import * as React from 'react';

import { NOTIFICATION_DURATION } from './notifications-store';

type UseNotificationLifetimeOptions = {
  duration?: number;
  enabled: boolean;
  onExpire: () => void;
  paused: boolean;
};

export const useNotificationLifetime = ({
  duration = NOTIFICATION_DURATION,
  enabled,
  onExpire,
  paused,
}: UseNotificationLifetimeOptions) => {
  const progressRef = React.useRef<HTMLDivElement>(null);
  const remaining = React.useRef(duration);
  const activeWork = React.useRef<(() => void) | undefined>();
  const expireCallback = React.useRef(onExpire);

  React.useEffect(() => {
    expireCallback.current = onExpire;
  }, [onExpire]);

  const cancel = React.useCallback(() => {
    activeWork.current?.();
    activeWork.current = undefined;
  }, []);

  React.useEffect(() => {
    const paint = (milliseconds: number) => {
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${milliseconds / duration})`;
      }
    };

    paint(remaining.current);
    if (!enabled || paused || remaining.current <= 0) return;

    const activeDuration = remaining.current;
    const startedAt = performance.now();
    let frameId: number | undefined;
    let stopped = false;

    const timeLeft = () =>
      Math.max(0, activeDuration - (performance.now() - startedAt));

    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timeoutId);
      if (frameId !== undefined) window.cancelAnimationFrame(frameId);
      remaining.current = timeLeft();
      paint(remaining.current);
    };

    activeWork.current = stop;

    const tick = () => {
      if (stopped) return;
      const millisecondsLeft = timeLeft();
      paint(millisecondsLeft);
      if (millisecondsLeft > 0) frameId = window.requestAnimationFrame(tick);
    };

    const timeoutId = window.setTimeout(() => {
      stop();
      remaining.current = 0;
      paint(0);
      expireCallback.current();
    }, activeDuration);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      stop();
      if (activeWork.current === stop) activeWork.current = undefined;
    };
  }, [duration, enabled, paused]);

  return { cancel, progressRef };
};
