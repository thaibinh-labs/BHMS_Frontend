import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { z } from 'zod';

import { normalizeFeedbackError } from '@/components/ui/notifications';
import type { Property } from '@/lib/api-contracts';
import { focusInvalidField, normalizeFieldPath } from '@/lib/form-feedback';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import { hierarchyFieldError } from '../lib/hierarchy-validation';

type Errors = Record<string, string>;

export const usePropertyCommand = (
  global: boolean,
  scope?: { propertyId: string; buildingId?: string },
) => {
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const running = React.useRef(false);
  const [errors, setErrors] = React.useState<Errors>({});
  const ownsQuery = (query: { queryKey: readonly unknown[] }) => {
    const [prefix, actorId, , resource, propertyId, buildingId] =
      query.queryKey;
    if (prefix !== 'actor' || actorId !== session.actor?.id) return false;
    if (
      ![
        'property',
        'properties',
        'property-access',
        'buildings',
        'building',
        'floors',
        'floor',
      ].includes(String(resource))
    )
      return false;
    if (!scope || resource === 'properties') return true;
    if (propertyId !== scope.propertyId) return false;
    return (
      !scope.buildingId ||
      !['floors', 'floor'].includes(String(resource)) ||
      buildingId === scope.buildingId
    );
  };
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'properties:command',
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, async () => {
        const results = await Promise.allSettled([
          invalidateQueriesAndWait(client, ownsQuery),
          session.revalidateActor(),
        ]);
        const rejected = results.find((result) => result.status === 'rejected');
        if (rejected?.status === 'rejected') throw rejected.reason;
      }),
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
          const name = field === 'displayorder' ? 'displayOrder' : field;
          return [name, [hierarchyFieldError(name, messages.join(' '))]];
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
              hierarchyFieldError(issue.path.join('.'), issue.message),
            ]),
          ),
    );
    return result.success ? result.data : null;
  };
  const authorize = async () => {
    const current = await session.revalidateActor();
    const access = global ? null : await context.revalidate();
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
    client.setQueryData(
      actorQueryKey(session.actor, 'property', value.id),
      value,
    );
  return {
    ...feedback,
    fail,
    finish,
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
