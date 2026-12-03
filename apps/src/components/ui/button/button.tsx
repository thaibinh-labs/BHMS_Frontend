import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { standaloneLinkDecoration } from '@/components/ui/link/link-decoration';
import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

import { Spinner } from '../spinner';

import {
  actionDefinitions,
  actionIcon,
  type ButtonAction,
} from './button-actions';

/**
 * Variants say how much a button matters, never how it looks: `primary` is the one action a
 * screen wants taken, `secondary` the other actions, `tertiary` the quiet ones inside content,
 * `link` a link-looking action. `tone="danger"` marks an action that deletes or ends something.
 */
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active',
        secondary:
          'border border-input bg-card text-foreground hover:bg-secondary',
        tertiary: 'bg-transparent text-foreground hover:bg-secondary',
        link: `text-primary ${standaloneLinkDecoration}`,
      },
      tone: {
        danger: '',
      },
      size: {
        md: 'h-control px-3.5 py-2',
        sm: 'h-control px-3 text-body',
        icon: 'size-touch',
      },
    },
    compoundVariants: [
      {
        variant: 'primary',
        tone: 'danger',
        className:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80',
      },
      {
        variant: 'secondary',
        tone: 'danger',
        className:
          'border-destructive text-destructive-text hover:bg-destructive-surface',
      },
      {
        variant: 'tertiary',
        tone: 'danger',
        className: 'text-destructive-text hover:bg-destructive-surface',
      },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export type ButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    isLoading?: boolean;
    icon?: React.ReactNode;
    /** A verb from the shared list: fills the icon, the label and the weight. */
    action?: ButtonAction;
    /** The thing the action works on, shown after the verb: "Create" + "tenant". */
    resource?: string;
    children?: React.ReactNode;
  };

const ActionLabel = ({
  action,
  resource,
}: {
  action: ButtonAction;
  resource?: string;
}) => {
  const t = useTranslate();
  const verb = t(actionDefinitions[action].label);

  return resource
    ? t('common:actionWithResource', {
        v0: verb,
        v1: resource.toLocaleLowerCase(),
      })
    : verb;
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      tone,
      size,
      asChild = false,
      children,
      isLoading,
      icon,
      action,
      resource,
      disabled,
      onClick,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';
    const definition = action ? actionDefinitions[action] : undefined;
    const resolvedTone =
      tone ??
      (definition && 'tone' in definition ? definition.tone : undefined);
    const resolvedIcon = icon ?? (action ? actionIcon(action) : undefined);
    const content =
      children ??
      (action ? <ActionLabel action={action} resource={resource} /> : null);

    return (
      <Comp
        className={cn(
          buttonVariants({
            variant: variant ?? definition?.variant,
            tone: resolvedTone,
            size,
            className,
          }),
        )}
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
            {!isLoading && resolvedIcon && (
              <span className="shrink-0">{resolvedIcon}</span>
            )}
            <span className="inline-flex min-w-0 items-center justify-center gap-2">
              {content}
            </span>
          </>
        )}
      </Comp>
    );
  },
);

Button.displayName = 'Button';

export { Button, buttonVariants };
