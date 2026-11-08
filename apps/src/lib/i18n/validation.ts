import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { z } from 'zod';

import { collectFormErrors } from '@/lib/form-feedback';

import { translate, useTranslate } from './instance';
import { resources, type MessageKey, type Translate } from './resources';

const isMessageKey = (value: unknown): value is MessageKey => {
  if (typeof value !== 'string') return false;
  const parts = value.split(':');
  if (parts.length !== 2) return false;
  const [namespace, key] = parts;

  return (
    Object.hasOwn(resources.vi, namespace) &&
    Object.hasOwn(resources.vi[namespace as keyof typeof resources.vi], key)
  );
};

export const formatValidationIssue = (
  issue: z.core.$ZodRawIssue | z.core.$ZodIssue,
  t: Translate = translate,
): string => {
  if (issue.code === 'custom' && isMessageKey(issue.params?.validationKey))
    return t(issue.params.validationKey);

  switch (issue.code) {
    case 'invalid_type':
      return t(
        issue.input === undefined || issue.input === null
          ? 'validation:required'
          : issue.expected === 'int'
            ? 'validation:integer'
            : 'validation:invalid',
      );
    case 'too_small':
      if (issue.origin === 'string' && issue.minimum === 1)
        return t('validation:required');

      return t(
        issue.origin === 'string'
          ? 'validation:textMinimum'
          : 'validation:minimum',
        { minimum: String(issue.minimum) },
      );
    case 'too_big':
      return t(
        issue.origin === 'string'
          ? 'validation:textMaximum'
          : 'validation:maximum',
        { maximum: String(issue.maximum) },
      );
    case 'invalid_format':
      return t(
        issue.format === 'email' ? 'validation:email' : 'validation:format',
      );
    case 'invalid_value':
      return t(
        issue.values.length > 1 ? 'validation:selection' : 'validation:invalid',
      );
    default:
      return t('validation:invalid');
  }
};

export const validationErrorMap =
  (t: Translate = translate): z.ZodErrorMap =>
  (issue) => ({ message: formatValidationIssue(issue, t) });

export const localizedResolver = <Input extends FieldValues, Output>(
  schema: z.ZodType<Output, Input>,
  t: Translate = translate,
) => zodResolver(schema, { error: validationErrorMap(t) });

/** Reword displayed client errors only. No submit, focus, reset, or server-error replacement. */
export const useLocalizedFormErrors = <T extends FieldValues>(
  form: UseFormReturn<T>,
  schema: z.ZodTypeAny,
) => {
  const t = useTranslate();

  const previous = useRef(t);

  useEffect(() => {
    if (previous.current === t) return;
    previous.current = t;
    const existing = collectFormErrors(form.formState.errors).filter(
      (error) => error.type !== 'server',
    );
    if (!existing.length) return;
    // Shipped form schemas are synchronous. Only refresh messages whose issue still exists.
    const result = schema.safeParse(form.getValues(), {
      error: validationErrorMap(t),
    });

    for (const error of existing) {
      if (isMessageKey(error.type)) {
        form.setError(error.field as Path<T>, {
          type: error.type,
          message: t(error.type),
        });
        continue;
      }

      const issue = !result.success
        ? result.error.issues.find(
            (issue) => issue.path.join('.') === error.field,
          )
        : undefined;
      const current = form.getFieldState(error.field as Path<T>).error;
      if (issue && current?.type !== 'server')
        form.setError(error.field as Path<T>, {
          type: current?.type ?? issue.code,
          message: issue.message,
        });
    }
  }, [form, schema, t]);
};
