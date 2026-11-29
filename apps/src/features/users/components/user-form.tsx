import * as React from 'react';
import { z } from 'zod';

import { InputField } from '@/components/ui/form/input-field';
import {
  normalizeFeedbackError,
  notifyApiError,
  type FeedbackContext,
} from '@/components/ui/notifications';
import type { ApiError } from '@/lib/api-error';
import { normalizeFieldPath } from '@/lib/form-feedback';
import {
  describeValidationIssue,
  useControlledErrors,
  type MessageMap,
} from '@/lib/i18n/controlled-errors';
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';
import { validationErrorMap } from '@/lib/i18n/validation';
import { useSession } from '@/lib/session/session-provider';
import { useAuthorityCheck, useRetryCountdown } from '@/lib/write-command';

export type FormErrors = Record<string, string>;

export const validateInput = <T,>(
  schema: z.ZodType<T>,
  value: unknown,
  setErrors: (errors: MessageMap) => void,
  t: Translate = translate,
): T | null => {
  const result = schema.safeParse(value, {
    error: validationErrorMap(t),
    reportInput: true,
  });

  if (result.success) {
    setErrors({});

    return result.data;
  }

  setErrors(
    Object.fromEntries(
      result.error.issues.map((issue) => [
        issue.path.join('.'),
        describeValidationIssue(issue),
      ]),
    ),
  );

  return null;
};

export const UserField = ({
  errors,
  name,
  ...props
}: React.ComponentProps<typeof InputField> & {
  errors: FormErrors;
}) => <InputField {...props} name={name} error={errors[name]} />;

export const useUserCommand = (
  resource: string,
  reportError: (
    error: ApiError,
    context: FeedbackContext,
  ) => void = notifyApiError,
) => {
  const t = useTranslate();
  const session = useSession();

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);

  const { errors, setErrors } = useControlledErrors();

  const check = useAuthorityCheck();
  const { retrySeconds, waitFor } = useRetryCountdown();
  const running = React.useRef(false);

  const blocked =
    retrySeconds > 0 ||
    error?.kind === 'concurrency-conflict' ||
    error?.kind === 'unexpected' ||
    error?.kind === 'forbidden';

  const run = async <T,>(
    write: () => Promise<T>,
    global = true,
  ): Promise<{
    value: T;
  } | null> => {
    if (running.current || blocked) return null;
    running.current = true;
    setBusy(true);
    setError(null);
    setErrors({});

    try {
      await check({
        allows: ({ actor, can }) =>
          !global ||
          (actor.hasGlobalPropertyAccess && can('access.users.manage')),
      });

      return { value: await write() };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      setError(failure);
      reportError(failure, { actorId: session.actor?.id, resource });
      setErrors(
        Object.fromEntries(
          Object.entries(failure.fieldErrors ?? {}).map(([key, messages]) => [
            normalizeFieldPath(key),
            messages.join(' '),
          ]),
        ),
      );
      waitFor(failure);
      if (failure.status === 403)
        void session.revalidateActor().catch(() => undefined);

      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    errors,
    setErrors,
    blocked,
    run,
    clear: () => {
      setError(null);
      setErrors({});
    },
  };
};
