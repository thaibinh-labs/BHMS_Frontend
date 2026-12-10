import { useCountUp } from '@/lib/use-count-up';

/**
 * A figure that counts up to `value`. The counting is drawn for sight only (`aria-hidden`); the
 * final value is always in the text for screen readers and tests. `format` gets fractions while
 * counting, so it must round (`Math.round`) when the figure is whole.
 */
export const AnimatedNumber = ({
  value,
  format,
  animate = true,
  className,
}: {
  value: number;
  format: (value: number) => string;
  /** False when the page has already played its entry, or on a refetch. */
  animate?: boolean;
  className?: string;
}) => {
  const shown = useCountUp(value, { enabled: animate });

  return (
    <span className={className}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
};
