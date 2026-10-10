import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

/** Native disabled buttons are skipped by Tab; their explanation must remain reachable. */
/* eslint-disable jsx-a11y/no-noninteractive-tabindex */
export const ActionReason = ({
  id,
  children,
  pending = false,
  className,
}: {
  id: string;
  children: ReactNode;
  pending?: boolean;
  className?: string;
}) => (
  <p
    id={id}
    tabIndex={0}
    role={pending ? 'status' : undefined}
    className={cn(
      'mt-2 break-words text-metadata text-muted-foreground',
      className,
    )}
  >
    {children}
  </p>
);
/* eslint-enable jsx-a11y/no-noninteractive-tabindex */
