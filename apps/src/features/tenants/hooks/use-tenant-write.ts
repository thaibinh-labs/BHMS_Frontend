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
import { queryDescriptor } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';

import type { TenantUpdated } from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';

type Phase = 'idle' | 'submitting' | 'saved' | 'rejected' | 'forbidden';

export type TenantWriteOutcome =
  | { done: TenantUpdated; error?: never }
  | { done?: never; error: ApiError };

/** What the caller must hold at the Property, re-checked before the write. */
export type TenantWriteNeeds = {
  owner?: boolean;
  sensitive?: boolean;
  /** The Tenant stops being readable here once saved, so its own read is not refreshed. */
  leaving?: string;
};

/**
 * One write to a Tenant at one Property: authority is re-checked first, a committed write
 * refreshes the Tenant queries, and failures are classified for the dialog or panel to show.
 * Every Tenant write carries the Tenant version, so a repeat is a stale version and needs no
 * idempotency key.
 */
export const useTenantWrite = (propertyId: string, resource: string) => {
  const t = useTranslate();
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();

  const running = useRef(false);
  const leaving = useRef<string>();
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ApiError>();

  const ownsQuery = tenantRefreshPolicy(session.actor, propertyId);
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource,
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, () =>
        // A Tenant that left the Property would answer 404, which reads as a failed refresh.
        invalidateQueriesAndWait(
          client,
          (query) =>
            ownsQuery(query) &&
            (!leaving.current ||
              queryDescriptor(query)?.tenantId !== leaving.current),
        ),
      ),
  });

  const authorize = async ({ owner, sensitive }: TenantWriteNeeds) => {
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
      (sensitive && !can('tenant.sensitive.read')) ||
      (owner && !actor.hasGlobalPropertyAccess)
    )
      throw createApiError('forbidden', {
        status: 403,
        title: t('common:actionNotPermitted'),
      });
  };

  const run = async (
    needs: TenantWriteNeeds,
    write: () => Promise<TenantUpdated>,
  ): Promise<TenantWriteOutcome | undefined> => {
    if (running.current || phase === 'forbidden' || phase === 'saved') return;
    running.current = true;
    leaving.current = needs.leaving;
    setPhase('submitting');
    setError(undefined);

    try {
      await authorize(needs);
      const done = await write();

      // The write is committed. A failed refresh never reopens submission.
      setPhase('saved');
      await feedback.afterSave();

      return { done };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      setError(failure);
      setPhase(failure.kind === 'forbidden' ? 'forbidden' : 'rejected');

      // Conflicts and field errors are shown by the caller; the rest get a notification.
      if (
        failure.kind !== 'validation' &&
        failure.kind !== 'concurrency-conflict' &&
        failure.kind !== 'lifecycle-conflict'
      )
        notifyApiError(failure, { actorId: session.actor?.id, resource }, t);

      return { error: failure };
    } finally {
      running.current = false;
    }
  };

  return {
    phase,
    error,
    busy: phase === 'submitting' || phase === 'saved',
    run,
    /** A failed attempt can be tried again after the user changes something. */
    reset: () => {
      // Functional updates, because a caller holds this object from an earlier render.
      setPhase((current) => (current === 'rejected' ? 'idle' : current));
      setError(undefined);
    },
    /** A saved write is done: the next one needs a fresh mount or an explicit `settle`. */
    settle: () =>
      setPhase((current) => (current === 'saved' ? 'idle' : current)),
  };
};
