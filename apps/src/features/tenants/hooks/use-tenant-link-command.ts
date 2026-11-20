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

import type { TenantUpdated } from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

type Phase = 'idle' | 'submitting' | 'saved' | 'rejected' | 'forbidden';

export type TenantLinkOutcome =
  | { done: TenantUpdated; error?: never }
  | { done?: never; error: ApiError };

/**
 * Link and unlink for one Property. Authority is re-checked before each write. Both calls
 * carry the Tenant version, so a repeat is a stale version and needs no idempotency key.
 */
export const useTenantLinkCommand = (propertyId: string) => {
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
    resource: 'tenants:link',
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, () =>
        invalidateQueriesAndWait(client, ownsQuery),
      ),
  });

  const authorize = async (owner: boolean) => {
    const { actor, access } = await context.revalidateAuthority({
      errorScope: 'caller',
    });
    if (
      !actor.isActive ||
      actor.id !== session.actor?.id ||
      access?.propertyId !== propertyId ||
      !access.effectiveCapabilities.includes('tenant.manage') ||
      (owner && !actor.hasGlobalPropertyAccess)
    )
      throw createApiError('forbidden', {
        status: 403,
        title: t('common:actionNotPermitted'),
      });
  };

  const run = async (
    owner: boolean,
    write: () => Promise<TenantUpdated>,
  ): Promise<TenantLinkOutcome | undefined> => {
    if (running.current || phase === 'forbidden' || phase === 'saved') return;
    running.current = true;
    setPhase('submitting');
    setError(undefined);

    try {
      await authorize(owner);
      const done = await write();

      // The write is committed. A failed refresh never reopens submission.
      setPhase('saved');
      await feedback.afterSave();

      return { done };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      setError(failure);
      setPhase(failure.kind === 'forbidden' ? 'forbidden' : 'rejected');

      // Conflicts and field errors are shown by the dialog; the rest get a notification.
      if (
        failure.kind !== 'validation' &&
        failure.kind !== 'concurrency-conflict' &&
        failure.kind !== 'lifecycle-conflict'
      )
        notifyApiError(
          failure,
          { actorId: session.actor?.id, resource: 'tenants:link' },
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
    /** Owner only. */
    link: (tenantId: string, version: number) =>
      run(true, () => tenantsApi.link(propertyId, tenantId, version)),
    endLink: (
      tenantId: string,
      input: { version: number; reason?: string | null },
    ) => run(false, () => tenantsApi.endLink(propertyId, tenantId, input)),
    /** A failed attempt can be retried after the user changes something. */
    reset: () => {
      if (phase === 'rejected') {
        setPhase('idle');
        setError(undefined);
      }
    },
  };
};
