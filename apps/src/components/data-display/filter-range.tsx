import type { ReactNode } from 'react';

/**
 * A from and to pair that reads as one condition: it spans two columns of the filter grid and keeps
 * both controls, each with its own label, side by side. Below the `sm` breakpoint it is one cell tall.
 */
export const FilterRange = ({
  label,
  children,
}: {
  /** Names the pair for assistive technology. */
  label: string;
  children: ReactNode;
}) => (
  <div
    role="group"
    aria-label={label}
    className="grid min-w-0 gap-form sm:col-span-2 sm:grid-cols-2"
  >
    {children}
  </div>
);
