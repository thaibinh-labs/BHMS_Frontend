import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import type { ControllerRenderProps, FieldValues } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { monthLabel, shiftMonth } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import { FieldError } from './field-error';
import { FormField } from './form';

/** A visible label above its control, with the error under it. */
export const FieldFrame = ({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  // The hint and the error sit outside the label, so the control's name stays the label.
  <div className="space-y-1 text-body">
    <label className="block space-y-1">
      <span className="font-medium">{label}</span>
      {children}
    </label>
    {hint && !error && (
      <p className="text-metadata text-muted-foreground">{hint}</p>
    )}
    {error && <FieldError message={error} />}
  </div>
);

export type Choice<V extends string> = {
  value: V;
  label: string;
  help?: string;
};

/**
 * Many choices, or choices that need a line of help, as one select. The help of the picked
 * choice shows under it, so the form keeps one field per row.
 */
export const ChoiceSelect = <V extends string>({
  label,
  value,
  options,
  onChange,
  error,
}: {
  label: string;
  value: V | undefined;
  options: readonly Choice<V>[];
  onChange: (value: V) => void;
  error?: string;
}) => (
  <FieldFrame
    label={label}
    error={error}
    hint={options.find((option) => option.value === value)?.help}
  >
    <Select value={value} onValueChange={(next) => onChange(next as V)}>
      <SelectTrigger aria-label={label} className="min-h-11">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </FieldFrame>
);

/**
 * A month filter as `YYYY-MM`, picked from a year before to a year after `around`, laid out
 * like the other list filters.
 */
export const MonthSelect = ({
  label,
  value,
  around,
  onChange,
  anyLabel,
}: {
  label: string;
  value: string;
  around: string;
  onChange: (value: string) => void;
  /** Offers no month at all, as `''`. */
  anyLabel?: string;
}) => {
  const months = Array.from({ length: 25 }, (_, index) =>
    shiftMonth(around, index - 12),
  );
  if (value && !months.includes(value)) months.push(value);
  months.sort();

  return (
    <label className="grid min-w-0 gap-2 text-body font-medium">
      {label}
      <Select
        value={value || (anyLabel ? SELECT_EMPTY_VALUE : value)}
        onValueChange={(next) =>
          onChange(next === SELECT_EMPTY_VALUE ? '' : next)
        }
      >
        <SelectTrigger aria-label={label} className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {anyLabel && (
            <SelectItem value={SELECT_EMPTY_VALUE}>{anyLabel}</SelectItem>
          )}
          {months.map((month) => (
            <SelectItem key={month} value={month}>
              {monthLabel(month)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
};

/**
 * One month as `YYYY-MM`, stepped back and forth from the value shown. A dialog that works on one
 * month uses it instead of a long list; `min` and `max` bound the steps. Filters keep `MonthSelect`.
 */
export const MonthStepper = ({
  label,
  value,
  onChange,
  min,
  max,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  error?: string;
}) => {
  const t = useTranslate();
  const labelId = React.useId();
  const before = shiftMonth(value, -1);
  const after = shiftMonth(value, 1);

  return (
    <div className="space-y-1 text-body">
      <span id={labelId} className="block font-medium">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        className="flex items-center gap-2"
      >
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={t('common:previousMonth')}
          disabled={min !== undefined && before < min}
          onClick={() => onChange(before)}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>
        <output
          aria-live="polite"
          className="flex min-h-11 min-w-32 flex-1 items-center justify-center rounded-control border bg-background font-medium tabular-nums"
        >
          {monthLabel(value)}
        </output>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={t('common:nextMonth')}
          disabled={max !== undefined && after > max}
          onClick={() => onChange(after)}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
      {error && <FieldError message={error} />}
    </div>
  );
};

/** A field of the form with its error, for controls that draw their own label. */
export const DialogControl = ({
  name,
  children,
}: {
  name: string;
  children: (
    field: ControllerRenderProps<FieldValues, string>,
    error: string | undefined,
  ) => React.ReactNode;
}) => (
  <FormField
    name={name}
    render={({ field, fieldState }) => (
      <>{children(field, fieldState.error?.message)}</>
    )}
  />
);

/** A labelled field of the form. */
export const DialogField = ({
  name,
  label,
  hint,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  children: (
    field: ControllerRenderProps<FieldValues, string>,
  ) => React.ReactNode;
}) => (
  <DialogControl name={name}>
    {(field, error) => (
      <FieldFrame label={label} hint={hint} error={error}>
        {children(field)}
      </FieldFrame>
    )}
  </DialogControl>
);
