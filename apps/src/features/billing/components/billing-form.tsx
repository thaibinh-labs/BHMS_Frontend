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

import { FormField } from '@/components/ui/form';
import type { ApiError } from '@/lib/api-error';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';

import { Labelled } from './billing-fields';

/**
 * The form of a billing dialog: the schema checks it, and a server field error lands on the
 * field `serverFields` names for it. A field the map does not name stays with the dialog's
 * write problem, so no message is lost.
 */
export const useBillingForm = <V extends FieldValues>({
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
export const BillingForm = <V extends FieldValues>({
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
export const BillingControl = ({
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
export const BillingField = ({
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
  <BillingControl name={name}>
    {(field, error) => (
      <Labelled label={label} hint={hint} error={error}>
        {children(field)}
      </Labelled>
    )}
  </BillingControl>
);
