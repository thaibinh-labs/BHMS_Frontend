import { ChevronRight } from 'lucide-react';
import * as React from 'react';

import { useTranslate } from '@/lib/i18n/instance';
import { cn } from '@/utils/cn';

/** A field whose value is picked in a modal: shows the choice, or a prompt, and opens it. */
export const PickerField = ({
  label,
  value,
  placeholder,
  error,
  disabled,
  onOpen,
}: {
  label: string;
  value: React.ReactNode | null;
  placeholder: string;
  error?: string;
  disabled?: boolean;
  onOpen: () => void;
}) => {
  const t = useTranslate();
  const id = React.useId();

  return (
    <div className="min-w-0 space-y-1">
      <span id={`${id}-label`} className="block text-body font-medium">
        {label}
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-labelledby={`${id}-label ${id}-value`}
        disabled={disabled}
        className={cn(
          'flex min-h-control w-full items-center justify-between gap-2 rounded-control border border-input bg-input-surface px-3 py-2 text-left text-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive',
        )}
        onClick={onOpen}
      >
        <span
          id={`${id}-value`}
          className={cn(
            'min-w-0 break-words',
            !value && 'text-muted-foreground',
          )}
        >
          {value ?? placeholder}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-metadata text-primary">
          {value && !disabled ? t('contracts:change') : null}
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </button>
      {error && (
        <p role="alert" className="text-metadata text-destructive">
          {error}
        </p>
      )}
    </div>
  );
};
