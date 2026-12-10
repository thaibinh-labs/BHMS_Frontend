import { useEffect, useRef, useState } from 'react';

const firstDuration = 700;
const changeDuration = 400;

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const easeOutCubic = (progress: number) => 1 - (1 - progress) ** 3;

/**
 * A number that counts to `target` with `requestAnimationFrame`: from 0 over 700 ms for the
 * first value, then from the value on screen over 400 ms for each change. With reduced motion,
 * or `enabled: false` (a refetch, a page that has already played its entry), it returns
 * `target` at once. The intermediate values are for sight only: show them through
 * `AnimatedNumber`, which keeps the final value for assistive technology.
 */
export const useCountUp = (target: number, { enabled = true } = {}) => {
  const [shown, setShown] = useState(() =>
    enabled && !prefersReducedMotion() ? 0 : target,
  );
  const current = useRef(shown);
  // Cleared by the first frame, not by the effect, so a StrictMode remount still plays 700 ms.
  const first = useRef(true);

  useEffect(() => {
    const show = (value: number) => {
      current.current = value;
      setShown(value);
    };

    if (!enabled || prefersReducedMotion() || current.current === target) {
      show(target);

      return undefined;
    }

    const from = current.current;
    const duration = first.current ? firstDuration : changeDuration;
    let start: number | undefined;
    let frame = 0;

    const tick = (now: number) => {
      first.current = false;
      start ??= now;
      const progress = Math.min((now - start) / duration, 1);
      show(
        progress < 1 ? from + (target - from) * easeOutCubic(progress) : target,
      );
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [target, enabled]);

  return enabled ? shown : target;
};
