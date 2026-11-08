import {
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  type SetStateAction,
} from 'react';
import type { z } from 'zod';

import { focusInvalidField } from '@/lib/form-feedback';

import { useTranslate } from './instance';
import type { MessageKey, MessageValues, Translate } from './resources';
import { formatValidationIssue } from './validation';

export type MessageDescriptor = { key: MessageKey; values?: MessageValues };
export type FeedbackMessage = string | MessageDescriptor;
export type MessageMap = Record<string, FeedbackMessage>;

export const message = (
  key: MessageKey,
  values?: MessageValues,
): MessageDescriptor => ({ key, values });

export const messageText = (
  value: FeedbackMessage | undefined,
  t: Translate,
): string | undefined =>
  typeof value === 'string' || value === undefined
    ? value
    : t(value.key, value.values);

/** Parse with `reportInput: true`, which separates a missing value from a wrong one. */
export const describeValidationIssue = (
  issue: z.core.$ZodIssue,
): MessageDescriptor => {
  let descriptor: MessageDescriptor = message('validation:invalid');
  formatValidationIssue(issue, (key, values) => {
    descriptor = message(key, values);

    return '';
  });

  return descriptor;
};

/** Local feedback is a descriptor; server feedback remains the response's string snapshot. */
export const useControlledErrors = (focusOnChange = true) => {
  const t = useTranslate();

  const [messages, update] = useState<MessageMap>({});
  const [focus, setFocus] = useState<{ field?: string; sequence: number }>({
    sequence: 0,
  });
  const latest = useRef(messages);

  latest.current = messages;

  const setErrors = useCallback(
    (action: SetStateAction<MessageMap>) => {
      const old = latest.current;
      const next = typeof action === 'function' ? action(old) : action;
      latest.current = next;
      update(next);
      const field = Object.keys(next)[0];
      if (focusOnChange)
        setFocus((previous) => ({ field, sequence: previous.sequence + 1 }));
    },
    [focusOnChange],
  );

  useEffect(() => {
    if (focus.field) focusInvalidField(focus.field);
  }, [focus]);

  const errors = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(messages).map(([field, value]) => [
          field,
          messageText(value, t)!,
        ]),
      ),
    [messages, t],
  );

  return { errors, setErrors };
};
