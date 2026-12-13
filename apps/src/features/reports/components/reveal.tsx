import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

const stepMs = 60;
const maxSteps = 6;

/**
 * A dashboard section that fades up when the page opens, one 60 ms step after the one before
 * it and at most six steps in. Reduced motion shows it at once.
 */
export const Reveal = ({
  step,
  className,
  children,
}: {
  step: number;
  className?: string;
  children: ReactNode;
}) => (
  <div
    className={cn(
      'min-w-0 animate-in fade-in-0 slide-in-from-bottom-2 fill-mode-backwards [animation-duration:240ms] motion-reduce:animate-none',
      className,
    )}
    style={{ animationDelay: `${Math.min(step, maxSteps) * stepMs}ms` }}
  >
    {children}
  </div>
);
