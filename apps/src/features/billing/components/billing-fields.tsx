import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiError } from '@/lib/api-error';
import { cn } from '@/utils/cn';

import { monthLabel } from '../lib/billing-labels';

/** A visible label above its control, with the error under it. */
export const Labelled = ({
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
    {error && (
      <p role="alert" className="text-metadata text-destructive">
        {error}
      </p>
    )}
  </div>
);

export type OptionCard<V extends string> = {
  value: V;
  label: string;
  help?: string;
  disabledReason?: string;
};

/** Choices with one line of help each, as cards the user reads before picking. */
export const OptionCards = <V extends string>({
  legend,
  name,
  value,
  options,
  onChange,
  error,
  columns = 2,
}: {
  legend: string;
  name: string;
  value: V | undefined;
  options: readonly OptionCard<V>[];
  onChange: (value: V) => void;
  error?: string;
  columns?: 1 | 2 | 3;
}) => (
  <fieldset className="space-y-2">
    <legend className="text-body font-medium">{legend}</legend>
    <div
      className={cn(
        'grid gap-form',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-3',
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'flex min-w-0 items-start gap-2 rounded-card border p-3',
            option.disabledReason
              ? 'cursor-not-allowed opacity-60'
              : 'cursor-pointer',
            value === option.value && 'border-primary bg-accent',
          )}
        >
          <input
            type="radio"
            className="mt-1 size-4 accent-primary"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={Boolean(option.disabledReason)}
            onChange={() => onChange(option.value)}
          />
          <span className="min-w-0">
            <span className="block text-body font-medium">{option.label}</span>
            {(option.disabledReason ?? option.help) && (
              <span className="block text-metadata text-muted-foreground">
                {option.disabledReason ?? option.help}
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
    {error && (
      <p role="alert" className="text-metadata text-destructive">
        {error}
      </p>
    )}
  </fieldset>
);

const shiftMonth = (month: string, delta: number) => {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + (number - 1) + delta;

  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
};

/**
 * A month as `YYYY-MM`, picked from a year before to a year after `around`. Prices and
 * assignments start on a month, never on a day, so a day picker would invite a wrong value.
 */
export const MonthSelect = ({
  label,
  value,
  around,
  onChange,
  error,
}: {
  label: string;
  value: string;
  around: string;
  onChange: (value: string) => void;
  error?: string;
}) => {
  const months = Array.from({ length: 25 }, (_, index) =>
    shiftMonth(around, index - 12),
  );
  if (value && !months.includes(value)) months.push(value);
  months.sort();

  return (
    <Labelled label={label} error={error}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {months.map((month) => (
            <SelectItem key={month} value={month}>
              {monthLabel(month)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Labelled>
  );
};

/** A failure the fields cannot show: a conflict, or a field the form does not have. */
export const WriteProblem = ({
  title,
  error,
  fields,
}: {
  title: string;
  error: ApiError | undefined;
  /** Server field names the form shows beside their control. */
  fields: readonly string[];
}) => {
  if (!error) return null;
  const elsewhere = Object.entries(error.fieldErrors)
    .filter(([name]) => !fields.includes(name))
    .flatMap(([, messages]) => messages);
  if (error.kind === 'validation' && !elsewhere.length) return null;

  return (
    <Alert variant="warning">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {error.kind === 'validation'
          ? elsewhere.join(' ')
          : error.detail ?? error.title}
      </AlertDescription>
    </Alert>
  );
};
