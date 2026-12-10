import * as React from 'react';
import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormDialogFooter } from '@/components/ui/dialog';
import type { ApiError } from '@/lib/api-error';
import { handleSubmitWithFeedback } from '@/lib/form-feedback';
import { useTranslate } from '@/lib/i18n/instance';
import {
  localizedResolver,
  useLocalizedFormErrors,
} from '@/lib/i18n/validation';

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
  /** Server field names the form shows beside their control, or a test for them. */
  fields: readonly string[] | ((name: string) => boolean);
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
    .filter(([name]) =>
      typeof fields === 'function' ? !fields(name) : !fields.includes(name),
    )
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
  /** Server field name to form path, as a map or, for list rows, a function. */
  serverFields?:
    | Record<string, Path<V>>
    | ((name: string) => Path<V> | undefined);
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
      const path =
        typeof serverFields === 'function'
          ? serverFields(field)
          : serverFields[field];
      if (path) setError(path, { type: 'server', message: messages[0] });
    }
    // The map is fixed for a dialog; only a new answer from the server matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldErrors, duplicated, setError]);

  return form;
};

const formLayout = 'flex min-h-0 flex-1 flex-col';

/** The form of a dialog that asks nothing, only a confirmation. */
export const ConfirmForm = ({
  onSubmit,
  children,
}: {
  onSubmit: () => void | Promise<void>;
  children: React.ReactNode;
}) => (
  <form
    noValidate
    className={formLayout}
    onSubmit={(event) => {
      event.preventDefault();
      void onSubmit();
    }}
  >
    {children}
  </form>
);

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
        className={formLayout}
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
