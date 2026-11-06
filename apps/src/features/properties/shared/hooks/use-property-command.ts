import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { z } from 'zod';

import { normalizeFeedbackError } from '@/components/ui/notifications';
import type { Property } from '@/features/properties/api/property-contracts';
import { hierarchyFieldError } from '@/features/properties/shared/lib/hierarchy-validation';
import { focusInvalidField, normalizeFieldPath } from '@/lib/form-feedback';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys, hierarchyRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

type Errors = Record<string, string>;

export type PropertyCommandOptions = {
  authority: 'global-property' | 'property-manage';
  scope?: { propertyId: string; buildingId?: string };
  fieldErrors?: {
    name: (key: string) => string;
    message: (field: string, message: string) => string;
  };
  refreshPolicy?: ReturnType<typeof hierarchyRefreshPolicy>;
};

export const usePropertyCommand = ({
  authority,
  scope,
  fieldErrors,
  refreshPolicy,
}: PropertyCommandOptions) => {
  const global = authority === 'global-property';
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const running = React.useRef(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const ownsQuery =
    refreshPolicy ?? hierarchyRefreshPolicy(session.actor, scope);
  const refresh = () =>
    withQueryFeedbackOwner(client, ownsQuery, async () => {
      const results = await Promise.allSettled([
        invalidateQueriesAndWait(client, ownsQuery),
        session.revalidateActor(),
      ]);
      const rejected = results.find((result) => result.status === 'rejected');
      if (rejected?.status === 'rejected') throw rejected.reason;
    });
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'properties:command',
    refresh,
  });
  React.useEffect(() => {
    const first = Object.keys(errors)[0];
    if (first) focusInvalidField(first);
  }, [errors]);

  const localizeFailure = (cause: unknown) => {
    const error = normalizeFeedbackError(cause);

    return {
      ...error,
      fieldErrors: Object.fromEntries(
        Object.entries(error.fieldErrors ?? {}).map(([key, messages]) => {
          const field = normalizeFieldPath(key).split('.').pop()!.toLowerCase();
          const name = fieldErrors
            ? fieldErrors.name(key)
            : field === 'displayorder'
              ? 'displayOrder'
              : field;

          return [
            name,
            [
              fieldErrors
                ? fieldErrors.message(name, messages.join(' '))
                : hierarchyFieldError(name, messages.join(' ')),
            ],
          ];
        }),
      ),
    };
  };

  const fail = (cause: unknown) => feedback.fail(localizeFailure(cause));

  const validate = <Schema extends z.ZodTypeAny>(
    schema: Schema,
    value: unknown,
  ): z.output<Schema> | null => {
    const result = schema.safeParse(value);
    setErrors(
      result.success
        ? {}
        : Object.fromEntries(
            result.error.issues.map((issue) => [
              issue.path.join('.'),
              fieldErrors
                ? fieldErrors.message(issue.path.join('.'), issue.message)
                : hierarchyFieldError(issue.path.join('.'), issue.message),
            ]),
          ),
    );

    return result.success ? result.data : null;
  };

  const authorize = async () => {
    const authority = global ? null : await context.revalidateAuthority();
    const current = authority?.actor ?? (await session.revalidateActor());
    const access = authority?.access ?? null;
    if (
      !current ||
      !current.isActive ||
      current.id !== session.actor?.id ||
      (global
        ? !current.hasGlobalPropertyAccess ||
          !current.globalCapabilities.includes('property.create')
        : !access?.effectiveCapabilities.includes('property.manage'))
    )
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Không có quyền thực hiện',
        fieldErrors: {},
      };
  };

  const blocked =
    Boolean(
      feedback.error &&
        [
          'concurrency-conflict',
          'unexpected',
          'forbidden',
          'not-found',
          'authentication-required',
          'rate-limited',
        ].includes(feedback.error.kind),
    ) || feedback.refreshFailed;

  const run = async <T>(write: () => Promise<T>): Promise<T | null> => {
    if (running.current || blocked) return null;
    running.current = true;
    setBusy(true);
    setErrors({});
    feedback.setError(null);

    try {
      await authorize();

      return await write();
    } catch (cause) {
      const error = localizeFailure(cause);
      feedback.fail(error);
      setErrors(
        Object.fromEntries(
          Object.entries(error.fieldErrors).map(([key, messages]) => [
            key,
            messages.join(' '),
          ]),
        ),
      );
      if (error.code === 'duplicate_resource')
        setErrors({ code: 'Mã đã được sử dụng trong phạm vi này.' });

      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const finish = async () => {
    running.current = true;
    setBusy(true);

    try {
      return await feedback.afterSave();
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const accept = (value: Property) =>
    client.setQueryData(hierarchyKeys.property(session.actor, value.id), value);

  return {
    ...feedback,
    fail,
    finish,
    refresh,
    busy,
    blocked,
    errors,
    setErrors,
    validate,
    authorize,
    run,
    accept,
    client,
  };
};
