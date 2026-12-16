import { useId } from 'react';

import { FieldError } from '@/components/ui/form/field-error';
import { cn } from '@/utils/cn';

export type SegmentedOption<V extends string> = {
  value: V;
  label: string;
  /** Why the option cannot be picked now; the option stays visible but inactive. */
  disabledReason?: string;
};

/**
 * Two or three short, exclusive choices as one joined control, the same height as a text field.
 * Each segment is a real radio, so arrow keys and screen readers work as in any radio group.
 * The hint under it explains the choice that is picked, not every choice at once.
 */
export const SegmentedControl = <V extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  hint,
  error,
  className,
  compact = false,
}: {
  legend: string;
  name: string;
  value: V | undefined;
  options: readonly SegmentedOption<V>[];
  onChange: (value: V) => void;
  hint?: string;
  error?: string;
  className?: string;
  /** Sits in a toolbar: the legend is screen-reader only; segments fill a phone row, else fit their text. */
  compact?: boolean;
}) => {
  const id = useId();
  const noteId = `${id}-note`;

  return (
    <fieldset
      className={cn('min-w-0 space-y-1 text-body', className)}
      aria-describedby={hint || error ? noteId : undefined}
    >
      <legend className={compact ? 'sr-only' : 'mb-1 font-medium'}>
        {legend}
      </legend>
      <div
        className={cn(
          'flex overflow-hidden rounded-control border border-input bg-background',
          compact ? 'min-h-control w-full sm:w-fit' : 'min-h-11 w-full',
        )}
      >
        {options.map((option) => (
          <label
            key={option.value}
            title={option.disabledReason}
            className={cn(
              'flex min-w-0 items-center justify-center border-l border-input text-center first:border-l-0',
              compact ? 'flex-auto px-2 sm:flex-none sm:px-4' : 'flex-1 px-3',
              'has-[:focus-visible]:relative has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              option.disabledReason
                ? 'cursor-not-allowed text-muted-foreground opacity-60'
                : 'cursor-pointer hover:bg-muted',
              value === option.value &&
                'bg-primary font-medium text-primary-foreground hover:bg-primary',
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={Boolean(option.disabledReason)}
              onChange={() => onChange(option.value)}
            />
            <span className={compact ? 'sm:whitespace-nowrap' : 'truncate'}>
              {option.label}
            </span>
            {option.disabledReason && (
              <span className="sr-only">: {option.disabledReason}</span>
            )}
          </label>
        ))}
      </div>
      {error ? (
        <FieldError id={noteId} message={error} />
      ) : (
        hint && (
          <p id={noteId} className="text-metadata text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </fieldset>
  );
};
