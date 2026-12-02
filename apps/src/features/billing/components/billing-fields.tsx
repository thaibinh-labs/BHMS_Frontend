import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { formatValidationIssue } from '@/lib/i18n/validation';

import {
  priceOf,
  type CalculationMethod,
  type ServiceCategory,
} from '../api/billing-contracts';
import {
  methodHelp,
  methodLabel,
  monthLabel,
  priceUnit,
} from '../lib/billing-labels';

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
  <Labelled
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
  </Labelled>
);

/**
 * A price on one row: how it is computed, the amount the method takes, and the month it starts.
 * Used where a price is first set, so adding a service and adding a price read the same.
 */
export const PriceFields = ({
  category,
  methods,
  method,
  onMethod,
  price,
  onPrice,
  startMonth,
  onStartMonth,
  aroundMonth,
  errors,
}: {
  category: ServiceCategory;
  methods: readonly CalculationMethod[];
  method: CalculationMethod;
  onMethod: (method: CalculationMethod) => void;
  price: string;
  onPrice: (price: string) => void;
  startMonth: string;
  onStartMonth: (month: string) => void;
  aroundMonth: string;
  errors: { method?: string; price?: string; startMonth?: string };
}) => {
  const t = useTranslate();
  const taken = priceOf(method);
  const unit = priceUnit(method, category, t);

  return (
    <div className="grid gap-form sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <ChoiceSelect
        label={t('billing:calculationMethod')}
        value={method}
        onChange={onMethod}
        error={errors.method}
        options={methods.map((value) => ({
          value,
          label: methodLabel(value, t),
          help: methodHelp(value, t),
        }))}
      />
      {taken ? (
        <Labelled
          label={
            taken === 'unitPrice'
              ? t('billing:unitPriceIn', { unit })
              : t('billing:amountIn', { unit })
          }
          error={errors.price}
        >
          <Input
            inputMode="numeric"
            maxLength={20}
            className="min-h-11"
            value={price}
            aria-invalid={Boolean(errors.price) || undefined}
            onChange={(event) => onPrice(event.target.value)}
          />
        </Labelled>
      ) : (
        <span aria-hidden="true" />
      )}
      <MonthSelect
        label={t('billing:fromMonth')}
        value={startMonth}
        around={aroundMonth}
        onChange={onStartMonth}
        error={errors.startMonth}
      />
    </div>
  );
};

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

/** The first message of each field of a failed schema check. */
export const fieldIssues = <F extends string>(
  error: { issues: Parameters<typeof formatValidationIssue>[0][] },
  t: Translate,
) => {
  const next: Partial<Record<F, string>> = {};
  for (const issue of error.issues)
    next[issue.path?.[0] as F] ??= formatValidationIssue(issue, t);

  return next;
};

/**
 * A failure the fields cannot show: a conflict, or a field the form does not have. When a
 * create got no answer, it says so once instead, since the outcome is not known to be a failure.
 */
export const WriteProblem = ({
  title,
  error,
  fields,
  uncertain = false,
}: {
  title: string;
  error: ApiError | undefined;
  /** Server field names the form shows beside their control. */
  fields: readonly string[];
  uncertain?: boolean;
}) => {
  const t = useTranslate();

  if (uncertain)
    return (
      <Alert variant="warning">
        <AlertTitle>{t('billing:outcomeUnknownTitle')}</AlertTitle>
        <AlertDescription>{t('billing:outcomeUnknownHelp')}</AlertDescription>
      </Alert>
    );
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

/** A server field error by its PascalCase name. */
export const serverError = (
  error: { fieldErrors: Record<string, string[]> } | undefined,
  name: string,
) => error?.fieldErrors[name]?.[0];

export const pascal = (field: string) =>
  field.replace(/^./, (first) => first.toUpperCase());

/** Cancel, then the dialog's own submit. */
export const DialogButtons = ({
  busy,
  close,
  children,
}: {
  busy: boolean;
  close: () => void;
  children: React.ReactNode;
}) => {
  const t = useTranslate();

  return (
    <FormDialogFooter>
      <Button type="button" variant="outline" disabled={busy} onClick={close}>
        {t('common:cancel')}
      </Button>
      {children}
    </FormDialogFooter>
  );
};
