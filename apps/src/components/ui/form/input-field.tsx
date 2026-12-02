import * as React from 'react';

import { Input, MoneyInput } from '@/components/ui/input';
import { cn } from '@/utils/cn';

import { FieldError } from './field-error';

/** Shared accessible wiring for controlled and registered inputs. */
export const InputField = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<typeof Input> & {
    label: string;
    name: string;
    error?: string;
    description?: React.ReactNode;
    fullWidth?: boolean;
    trailingAction?: React.ReactNode;
    leadingIcon?: React.ReactNode;
    reserveErrorSpace?: boolean;
    /** An amount of money: shown in groups of three digits, and `onValueChange` gets the digits. */
    money?: boolean;
    onValueChange?: (digits: string) => void;
  }
>(
  (
    {
      label,
      name,
      error,
      description,
      fullWidth,
      trailingAction,
      leadingIcon,
      reserveErrorSpace = true,
      money = false,
      onValueChange,
      id: suppliedId,
      'aria-describedby': describedBy,
      ...props
    },
    ref,
  ) => {
    const uniqueId = React.useId();

    const id = suppliedId ?? uniqueId;
    const descriptionIds =
      [
        describedBy,
        description ? `${id}-description` : undefined,
        error ? `${id}-error` : undefined,
      ]
        .filter(Boolean)
        .join(' ') || undefined;

    const fieldClass = cn(
      props.className,
      leadingIcon && 'pl-9',
      trailingAction && 'pr-12',
    );

    return (
      <div
        className={`grid min-w-0 content-start gap-2${fullWidth ? ' sm:col-span-2' : ''}`}
      >
        <label htmlFor={id} className="text-body font-medium">
          {label}
        </label>
        <div className="relative min-w-0">
          {leadingIcon && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
              {leadingIcon}
            </span>
          )}
          {money ? (
            <MoneyInput
              {...props}
              ref={ref}
              id={id}
              name={name}
              value={String(props.value ?? '')}
              onValueChange={onValueChange ?? (() => undefined)}
              aria-invalid={Boolean(error) || props['aria-invalid']}
              aria-describedby={descriptionIds}
              className={fieldClass}
            />
          ) : (
            <Input
              {...props}
              ref={ref}
              id={id}
              name={name}
              aria-invalid={Boolean(error) || props['aria-invalid']}
              aria-describedby={descriptionIds}
              className={fieldClass}
            />
          )}
          {trailingAction && (
            <div className="absolute inset-y-0 right-0 flex items-center">
              {trailingAction}
            </div>
          )}
        </div>
        {description && (
          <p
            id={`${id}-description`}
            className="text-body text-muted-foreground"
          >
            {description}
          </p>
        )}
        {(reserveErrorSpace || error) && (
          <FieldError id={`${id}-error`} message={error} />
        )}
      </div>
    );
  },
);

InputField.displayName = 'InputField';
