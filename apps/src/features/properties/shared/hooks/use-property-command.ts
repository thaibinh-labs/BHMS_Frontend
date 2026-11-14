import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { z } from 'zod';

import { normalizeFeedbackError } from '@/components/ui/notifications';
import type { Property } from '@/features/properties/api/property-contracts';
import {
  propertyKeys,
  hierarchyRefreshPolicy,
} from '@/features/properties/api/property-keys';
import { createApiError } from '@/lib/api-error';
import { normalizeFieldPath } from '@/lib/form-feedback';
import {
  useControlledErrors,
  describeValidationIssue,
} from '@/lib/i18n/controlled-errors';
import { useTranslate } from '@/lib/i18n/instance';
import { validationErrorMap } from '@/lib/i18n/validation';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import { canCreateProperty } from '../../access-reads';

export type PropertyCommandOptions = {
  authority: 'global-property' | 'property-manage';
  scope?: {
    propertyId: string;
    buildingId?: string;
  };
  fieldErrors?: {
    name: (key: string) => string;
  };
  refreshPolicy?: ReturnType<typeof hierarchyRefreshPolicy>;
};

export const usePropertyCommand = ({
  authority,
  scope,
  fieldErrors,
  refreshPolicy,
}: PropertyCommandOptions) => {
  const t = useTranslate();

  const global = authority === 'global-property';

  const session = useSession();
  const context = usePropertyContext();

  const client = useQueryClient();

  const [busy, setBusy] = React.useState(false);
  const running = React.useRef(false);

  const { errors, setErrors } = useControlledErrors();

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

  const localizeFailure = (cause: unknown) => {
    const error = normalizeFeedbackError(cause, t);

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

          return [name, messages];
        }),
      ),
    };
  };

  const fail = (cause: unknown) => feedback.fail(localizeFailure(cause));

  const validate = <Schema extends z.ZodTypeAny>(
    schema: Schema,
    value: unknown,
  ): z.output<Schema> | null => {
    const result = schema.safeParse(value, {
      error: validationErrorMap(t),
      reportInput: true,
    });
    setErrors(
      result.success
        ? {}
        : Object.fromEntries(
            result.error.issues.map((issue) => [
              issue.path.join('.'),
              describeValidationIssue(issue),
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
        ? !canCreateProperty(current)
        : !access?.effectiveCapabilities.includes('property.manage'))
    )
      throw createApiError('forbidden', {
        status: 403,
        title: t('common:actionNotPermitted'),
      });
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
        setErrors({ code: t('properties:codeIsAlreadyUsedInThisScope') });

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
    client.setQueryData(propertyKeys.property(session.actor, value.id), value);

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
