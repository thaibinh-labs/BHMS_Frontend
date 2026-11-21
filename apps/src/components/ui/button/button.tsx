import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { standaloneLinkDecoration } from '@/components/ui/link/link-decoration';
import { cn } from '@/utils/cn';

import { Spinner } from '../spinner';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        'destructive-outline':
          'border border-destructive bg-card text-destructive-text hover:bg-destructive-surface',
        outline:
          'border border-input bg-card text-foreground hover:bg-secondary',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-accent/40',
        ghost: 'bg-transparent text-foreground hover:bg-secondary',
        link: `text-primary ${standaloneLinkDecoration}`,
      },
      size: {
        default: 'h-control px-3.5 py-2',
        sm: 'h-control px-3 text-body',
        lg: 'h-touch px-5',
        icon: 'size-touch',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    isLoading?: boolean;
    icon?: React.ReactNode;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      children,
      isLoading,
      icon,
      disabled,
      onClick,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        aria-busy={isLoading || undefined}
        aria-disabled={asChild && (disabled || isLoading) ? true : undefined}
        disabled={!asChild ? disabled || isLoading : undefined}
        onClick={(event) => {
          if (asChild && (disabled || isLoading)) {
            event.preventDefault();
            event.stopPropagation();

            return;
          }

          onClick?.(event);
        }}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {isLoading && (
              <span aria-hidden="true" className="inline-flex shrink-0">
                <Spinner size="sm" className="text-current" />
              </span>
            )}
            {!isLoading && icon && <span className="shrink-0">{icon}</span>}
            <span className="inline-flex min-w-0 items-center justify-center gap-2">
              {children}
            </span>
          </>
        )}
      </Comp>
    );
  },
);

Button.displayName = 'Button';

export { Button, buttonVariants };
