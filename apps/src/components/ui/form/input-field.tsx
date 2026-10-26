import * as React from 'react';

import { Input } from '@/components/ui/input';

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
  }
>(
  (
    {
      label,
      name,
      error,
      description,
      fullWidth,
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
    return (
      <div
        className={`grid min-w-0 content-start gap-2${fullWidth ? ' sm:col-span-2' : ''}`}
      >
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <Input
          {...props}
          ref={ref}
          id={id}
          name={name}
          aria-invalid={Boolean(error) || props['aria-invalid']}
          aria-describedby={descriptionIds}
        />
        {description && (
          <p id={`${id}-description`} className="text-sm text-muted-foreground">
            {description}
          </p>
        )}
        <FieldError id={`${id}-error`} message={error} />
      </div>
    );
  },
);
InputField.displayName = 'InputField';
