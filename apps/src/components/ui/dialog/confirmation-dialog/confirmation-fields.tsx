import type { HTMLAttributes } from 'react';

import { cn } from '@/utils/cn';

/** Presentation only: callers retain fieldsets, controls, validation and state. */
export const confirmationFieldsClassName =
  'grid min-w-0 gap-form text-body [overflow-wrap:anywhere]';

export const confirmationLabelClassName =
  'flex min-h-touch min-w-0 items-center gap-toolbar py-2 text-body [overflow-wrap:anywhere] [&>input]:shrink-0';

export const confirmationFooterClassName =
  'min-w-0 gap-toolbar [overflow-wrap:anywhere] [&>button]:h-auto [&>button]:min-h-touch [&>button]:min-w-0 [&>button]:whitespace-normal';

/** Keep acknowledgement feedback adjacent instead of adding another section gap. */
export const ConfirmationFieldGroup = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('grid min-w-0 gap-2', className)} {...props} />
);
