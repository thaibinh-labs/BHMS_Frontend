import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import {
  FormProvider,
  useForm,
  type ControllerRenderProps,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogFooter } from '@/components/ui/dialog';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiError } from '@/lib/api-error';
import { monthLabel, shiftMonth } from '@/lib/business-date';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';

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
 * A month as `YYYY-MM`, picked from a year before to a year after `around`. Prices and
 * assignments start on a month, never on a day, so a day picker would invite a wrong value.
 */
export const MonthSelect = ({
  label,
  value,
  around,
  onChange,
  error,
  anyLabel,
}: {
  label: string;
  value: string;
  around: string;
  onChange: (value: string) => void;
  error?: string;
  /** Offers no month at all, as `''`, for a filter. */
  anyLabel?: string;
}) => {
  const months = Array.from({ length: 25 }, (_, index) =>
    shiftMonth(around, index - 12),
  );
  if (value && !months.includes(value)) months.push(value);
  months.sort();

  return (
    <FieldFrame label={label} error={error}>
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
    </FieldFrame>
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
      {error && (
        <p role="alert" className="text-metadata text-destructive">
          {error}
        </p>
      )}
    </div>
  );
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
        <AlertTitle>{t('common:outcomeUnknownTitle')}</AlertTitle>
        <AlertDescription>{t('common:outcomeUnknownHelp')}</AlertDescription>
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

/**
 * Đóng, then the dialog's own submit. Đóng never shares a verb with a business action such as
 * Hủy nháp; `dismissLabel` replaces it where another word is clearer, such as Quay lại.
 */
export const DialogButtons = ({
  busy,
  close,
  dismissLabel,
  children,
}: {
  busy: boolean;
  close: () => void;
  dismissLabel?: string;
  children: React.ReactNode;
}) => {
  return (
    <FormDialogFooter>
      <Button action="close" type="button" disabled={busy} onClick={close}>
        {dismissLabel}
      </Button>
      {children}
    </FormDialogFooter>
  );
};

/**
 * The form of a dialog: the schema checks it, and a server field error lands on the
 * field `serverFields` names for it. A field the map does not name stays with the dialog's
 * write problem, so no message is lost.
 */
export const useDialogForm = <V extends FieldValues>({
  schema,
  defaultValues,
  error,
  serverFields = {},
  duplicate,
}: {
  schema: z.ZodType;
  defaultValues: V;
  error?: ApiError;
  serverFields?: Record<string, Path<V>>;
  /** Where a duplicate conflict shows, since the server names no field for it. */
  duplicate?: { path: Path<V>; message: string };
}) => {
  const t = useTranslate();
  const form = useForm<V>({
    defaultValues: defaultValues as DefaultValues<V>,
    resolver: localizedResolver(
      schema as z.ZodType<unknown, FieldValues>,
      t,
    ) as never,
  });
  useLocalizedFormErrors(form, schema);

  const { setError } = form;
  const fieldErrors = error?.fieldErrors;
  const duplicated = error?.kind === 'duplicate-conflict';
  React.useEffect(() => {
    if (duplicated && duplicate)
      setError(duplicate.path, { type: 'server', message: duplicate.message });
    if (!fieldErrors) return;

    for (const [field, messages] of Object.entries(fieldErrors)) {
      const path = serverFields[field];
      if (path) setError(path, { type: 'server', message: messages[0] });
    }
    // The map is fixed for a dialog; only a new answer from the server matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldErrors, duplicated, setError]);

  return form;
};

/**
 * Wraps a dialog's body and footer in one form. A valid submit hands over the values as
 * typed, since the API layer parses them again.
 */
export const DialogForm = <V extends FieldValues>({
  form,
  onSubmit,
  skip,
  children,
}: {
  form: UseFormReturn<V>;
  onSubmit: (values: V) => void | Promise<void>;
  /** A submit that asks nothing of the form, such as keeping what is already there. */
  skip?: { when: boolean; run: () => void };
  children: React.ReactNode;
}) => {
  const t = useTranslate();
  const submit = handleSubmitWithFeedback(
    form,
    () => onSubmit(form.getValues()),
    undefined,
    t,
  );

  return (
    <FormProvider {...form}>
      <form
        noValidate
        className="flex min-h-0 flex-1 flex-col"
        onSubmit={(event) => {
          if (skip?.when) {
            event.preventDefault();
            skip.run();
          } else void submit(event);
        }}
      >
        {children}
      </form>
    </FormProvider>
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
