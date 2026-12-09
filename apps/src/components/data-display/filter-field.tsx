import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** A label above one filter control; every list filter shares this label style and the 44 px control height. */
export const FilterField = ({
  label,
  className,
  children,
}: {
  label: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <label
    className={cn(
      'grid min-w-0 gap-2 text-body font-medium [&_[role=combobox]]:min-h-11 [&_input]:min-h-11',
      className,
    )}
  >
    {label}
    {children}
  </label>
);
