import * as React from 'react';
import { z } from 'zod';

import { FieldError } from '@/components/ui/form/field-error';
import { Label } from '@/components/ui/form/label';
import { Input } from '@/components/ui/input';
import {
  normalizeFeedbackError,
  notifyApiError,
  type FeedbackContext,
} from '@/components/ui/notifications';
import type { ApiError } from '@/lib/api-error';
import { focusInvalidField } from '@/lib/form-feedback';
import { useSession } from '@/lib/session/session-provider';

export type FormErrors = Record<string, string>;
export const validateInput = <T,>(
  schema: z.ZodType<T>,
  value: unknown,
  setErrors: (errors: FormErrors) => void,
): T | null => {
  const result = schema.safeParse(value);
  if (result.success) {
    setErrors({});
    return result.data;
  }
  setErrors(
    Object.fromEntries(
      result.error.issues.map((issue) => [
        issue.path.join('.'),
        'Thông tin chưa hợp lệ. Kiểm tra giá trị bắt buộc và giới hạn ký tự.',
      ]),
    ),
  );
  return null;
};

export const UserField = ({
  label,
  name,
  errors,
  ...props
}: React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  errors: FormErrors;
}) => {
  const id = React.useId();
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        {...props}
        name={name}
        id={id}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-error` : undefined}
      />
      <FieldError id={`${id}-error`} message={errors[name]} />
    </div>
  );
};

export const useUserCommand = (
  resource: string,
  reportError: (
    error: ApiError,
    context: FeedbackContext,
  ) => void = notifyApiError,
) => {
  const session = useSession();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [retryAt, setRetryAt] = React.useState(0);
  const [waiting, setWaiting] = React.useState(false);
  const running = React.useRef(false);
  React.useEffect(() => {
    const field = Object.keys(errors)[0];
    if (field) focusInvalidField(field);
  }, [errors]);
  React.useEffect(() => {
    if (!retryAt) return undefined;
    setWaiting(true);
    const timer = window.setTimeout(
      () => setWaiting(false),
      Math.max(0, retryAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [retryAt]);
  const blocked =
    waiting ||
    retryAt > Date.now() ||
    error?.kind === 'concurrency-conflict' ||
    error?.kind === 'unexpected' ||
    error?.kind === 'forbidden';
  const run = async <T,>(
    write: () => Promise<T>,
    global = true,
  ): Promise<{ value: T } | null> => {
    if (running.current || blocked) return null;
    running.current = true;
    setBusy(true);
    setError(null);
    setErrors({});
    try {
      const current = await session.revalidateActor();
      if (
        !current ||
        current.id !== session.actor?.id ||
        !current.isActive ||
        (global &&
          (!current.hasGlobalPropertyAccess ||
            !current.globalCapabilities.includes('access.users.manage')))
      ) {
        throw {
          kind: 'forbidden',
          status: 403,
          title: 'Không có quyền thực hiện',
          fieldErrors: {},
        } satisfies ApiError;
      }
      return { value: await write() };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause);
      setError(failure);
      reportError(failure, { actorId: session.actor?.id, resource });
      setErrors(
        Object.fromEntries(
          Object.entries(failure.fieldErrors ?? {}).map(([key, messages]) => [
            key
              .split('.')
              .map((part) => part.charAt(0).toLowerCase() + part.slice(1))
              .join('.'),
            messages.join(' '),
          ]),
        ),
      );
      if (failure.status === 429 && failure.retryAfterSeconds)
        setRetryAt(Date.now() + failure.retryAfterSeconds * 1000);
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
