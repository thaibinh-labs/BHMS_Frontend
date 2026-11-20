import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import {
  normalizeFeedbackError,
  notifyApiError,
} from '@/components/ui/notifications';
import { createApiError, type ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { usePropertyContext } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import {
  hasSensitiveValue,
  type TenantUpdate,
  type TenantUpdated,
} from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

type Phase = 'idle' | 'submitting' | 'saved' | 'rejected' | 'forbidden';

export type TenantUpdateOutcome =
  | { updated: TenantUpdated; error?: never }
  | { updated?: never; error: ApiError };

/**
 * Tenant update for one Tenant. Authority is re-checked before the write. The `version`
 * in the body makes a repeat safe: a second send of the same body is a stale version, so
 * no idempotency key is needed and an unknown outcome is settled by reloading.
 */
export const useTenantUpdateCommand = (
  propertyId: string,
  tenantId: string,
) => {
  const t = useTranslate();
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();

  const running = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ApiError>();

  const ownsQuery = tenantRefreshPolicy(session.actor, propertyId);
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'tenants:update',
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, () =>
        invalidateQueriesAndWait(client, ownsQuery),
      ),
  });

  const authorize = async (input: TenantUpdate) => {
    const { actor, access } = await context.revalidateAuthority({
      errorScope: 'caller',
    });
    const can = (capability: string) =>
      Boolean(access?.effectiveCapabilities.includes(capability));
    if (
      !actor.isActive ||
      actor.id !== session.actor?.id ||
      access?.propertyId !== propertyId ||
      !can('tenant.manage') ||
      (hasSensitiveValue(input) && !can('tenant.sensitive.read'))
    )
      throw createApiError('forbidden', {
        status: 403,
        title: t('common:actionNotPermitted'),
      });
  };

  const update = async (
    input: TenantUpdate,
  ): Promise<TenantUpdateOutcome | undefined> => {
    if (running.current || phase === 'forbidden' || phase === 'saved') return;
    running.current = true;
    setPhase('submitting');
    setError(undefined);

    try {
      await authorize(input);
      const updated = await tenantsApi.update(propertyId, tenantId, input);

      // The write is committed. A failed refresh never reopens submission.
      setPhase('saved');
      await feedback.afterSave();

      return { updated };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      setError(failure);
      setPhase(failure.kind === 'forbidden' ? 'forbidden' : 'rejected');

      // Field and conflict errors are shown in the form; the rest get a notification.
      if (
        failure.kind !== 'validation' &&
        failure.kind !== 'duplicate-conflict' &&
        failure.kind !== 'concurrency-conflict'
      )
        notifyApiError(
          failure,
          { actorId: session.actor?.id, resource: 'tenants:update' },
          t,
        );

      return { error: failure };
    } finally {
      running.current = false;
    }
  };

  return {
    phase,
    error,
    busy: phase === 'submitting' || phase === 'saved',
    locked: phase === 'forbidden' || phase === 'saved',
    update,
  };
};
