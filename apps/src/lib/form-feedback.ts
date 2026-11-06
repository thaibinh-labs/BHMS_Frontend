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
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

export const collectFormErrors = (
  errors: FieldErrors,
  prefix = '',
): {
  field: string;
  message: string;
  type?: string;
}[] =>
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

/** Normalize released server field paths for both RHF and controlled adapters. */
export const normalizeFieldPath = (path: string) =>
  path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .map((part) => part.charAt(0).toLowerCase() + part.slice(1))
    .join('.');

/** Focus the field itself; controlled forms and RHF share the same fallback. */
export const focusInvalidField = (field: string) => {
  const target =
    document.getElementById(`field-${field}`) ??
    Array.from(document.getElementsByName(field))
      .reverse()
      .find(
        (element) =>
          element instanceof HTMLElement &&
          !element.closest('fieldset[disabled]'),
      );

  if (target instanceof HTMLElement) {
    // Native disclosures keep drafts mounted, but their controls need revealing
    // before the browser can focus them.
    let ancestor = target.parentElement;

    while (ancestor) {
      if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
      ancestor = ancestor.parentElement;
    }

    target.focus();
  }
};

export const reportInvalidForm = <T extends FieldValues>(
  form: UseFormReturn<T>,
  errors: FieldErrors<T>,
  context: FeedbackContext & {
    inlineOnly?: boolean;
  } = {},
  t: Translate = translate,
) => {
  const items = collectFormErrors(errors);
  if (!context.inlineOnly)
    notifyInvalidSubmit(
      items.map((item) => item.message),
      { actorId: useNotifications.getState().actorId ?? undefined, ...context },
      t,
    );

  if (items[0]) {
    form.setFocus(items[0].field as Path<T>);
    focusInvalidField(items[0].field);
  }
};

export const handleSubmitWithFeedback = <T extends FieldValues>(
  form: UseFormReturn<T>,
  onValid: SubmitHandler<T>,
  context: FeedbackContext & {
    inlineOnly?: boolean;
  } = {},
  t: Translate = translate,
) =>
  form.handleSubmit(onValid, (errors) =>
    reportInvalidForm(form, errors, context, t),
  );
