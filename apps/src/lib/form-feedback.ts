import type {
  FieldErrors,
  FieldValues,
  Path,
  SubmitHandler,
  UseFormReturn,
} from 'react-hook-form';

import {
  notifyInvalidSubmit,
  useNotifications,
  type FeedbackContext,
} from '@/components/ui/notifications';

export const collectFormErrors = (
  errors: FieldErrors,
  prefix = '',
): { field: string; message: string; type?: string }[] =>
  Object.entries(errors).flatMap(([name, value]) => {
    if (!value || typeof value !== 'object' || name === 'ref') return [];
    const field = prefix ? `${prefix}.${name}` : name;
    if (typeof value.message === 'string')
      return [
        {
          field,
          message: value.message,
          type: typeof value.type === 'string' ? value.type : undefined,
        },
      ];
    return collectFormErrors(value as FieldErrors, field);
  });

export const reportInvalidForm = <T extends FieldValues>(
  form: UseFormReturn<T>,
  errors: FieldErrors<T>,
  context: FeedbackContext = {},
) => {
  const items = collectFormErrors(errors);
  notifyInvalidSubmit(
    items.map((item) => item.message),
    { actorId: useNotifications.getState().actorId ?? undefined, ...context },
  );
  if (items[0]) {
    form.setFocus(items[0].field as Path<T>);
    document.getElementById(`field-${items[0].field}`)?.focus();
  }
};

export const handleSubmitWithFeedback = <T extends FieldValues>(
  form: UseFormReturn<T>,
  onValid: SubmitHandler<T>,
  context: FeedbackContext = {},
) =>
  form.handleSubmit(onValid, (errors) =>
    reportInvalidForm(form, errors, context),
  );
