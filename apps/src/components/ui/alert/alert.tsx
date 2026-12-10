import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/utils/cn';

const alertVariants = cva(
  'relative w-full rounded-card border [&>svg]:absolute [&>svg]:size-4 [&>svg]:text-foreground',
  {
    variants: {
      // compact: a one- or two-line notice inside a dialog; default: a page message or a write problem.
      size: {
        default:
          'px-4 py-3 text-body [&>svg]:left-4 [&>svg]:top-3.5 [&>svg~*]:pl-7',
        compact:
          'px-toolbar py-2 text-metadata [&>svg]:left-toolbar [&>svg]:top-2.5 [&>svg~*]:pl-6',
      },
      variant: {
        default: 'bg-card text-foreground',
        warning:
          'border-warning/30 bg-warning-surface text-warning [&>svg]:text-warning',
        destructive:
          'border-destructive/30 bg-destructive-surface text-destructive-text [&>svg]:text-destructive-text',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type AlertProps = React.HTMLAttributes<HTMLDivElement> &
  VariantProps<typeof alertVariants>;

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, size, ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn(alertVariants({ variant, size }), className)}
      {...props}
    />
  ),
);

Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('mb-1 font-medium leading-none tracking-tight', className)}
    {...props}
  />
));

AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('[&_p]:leading-relaxed', className)}
    {...props}
  />
));

AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertDescription, AlertTitle };
