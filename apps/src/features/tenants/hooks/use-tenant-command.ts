import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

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
  type TenantCreate,
  type TenantCreated,
} from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

type Phase =
  | 'idle'
  | 'submitting'
  | 'saved'
  | 'rejected'
  | 'uncertain'
  | 'forbidden';

export type TenantCreateOutcome =
  | { created: TenantCreated; error?: never }
  | { created?: never; error: ApiError };

// No response, a server failure, a retry racing the first attempt, or an unreadable
// 2xx body: the Tenant may exist. Mirrors `sendCreate`, which keeps the key for these.
const isUncertain = (error: ApiError) =>
  error.status === null ||
  error.status >= 500 ||
  error.kind === 'concurrency-conflict';

/**
 * Tenant create for one Property. Authority is re-checked before the write. After an
 * unknown outcome the form stays locked and `resend` repeats the same body, so
 * `sendCreate` reuses the same Idempotency-Key and the server cannot create twice.
 */
export const useTenantCommand = (propertyId: string) => {
  const t = useTranslate();
  const session = useSession();
  const context = usePropertyContext();
  const client = useQueryClient();

  const running = useRef(false);
  const pending = useRef<TenantCreate>();
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ApiError>();
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);

  const ownsQuery = tenantRefreshPolicy(session.actor, propertyId);
  const feedback = useOperationFeedback({
    actorId: session.actor?.id,
    resource: 'tenants:create',
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, () =>
        invalidateQueriesAndWait(client, ownsQuery),
      ),
  });

  useEffect(() => {
    if (retryAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryAt) window.clearInterval(timer);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [retryAt]);

  const retrySeconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  const locked =
    phase === 'uncertain' || phase === 'forbidden' || phase === 'saved';
  const busy = phase === 'submitting' || phase === 'saved';

  const authorize = async (input: TenantCreate) => {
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

  const send = async (
    input: TenantCreate,
  ): Promise<TenantCreateOutcome | undefined> => {
    if (running.current) return;
    running.current = true;
    setPhase('submitting');
    setError(undefined);
    let sent = false;

    try {
      await authorize(input);
      sent = true;
      pending.current = input;
      const created = await tenantsApi.create(propertyId, input);

      // The write is committed. A failed refresh never reopens submission.
      pending.current = undefined;
      setPhase('saved');
      await feedback.afterSave();

      return { created };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      const uncertain = sent && isUncertain(failure);
      setError(failure);
      setPhase(
        uncertain
          ? 'uncertain'
          : failure.kind === 'forbidden'
            ? 'forbidden'
            : 'rejected',
      );
      if (!uncertain) pending.current = undefined;

      if (failure.status === 429 && failure.retryAfterSeconds) {
        setNow(Date.now());
        setRetryAt(Date.now() + failure.retryAfterSeconds * 1000);
      }

      // Field and conflict errors are shown in the form; the rest get a notification.
      if (!uncertain && failure.kind !== 'validation')
        notifyApiError(
          failure,
          { actorId: session.actor?.id, resource: 'tenants:create' },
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
    retrySeconds,
    locked,
    blocked: locked || retrySeconds > 0,
    busy,
    /** A new create intent. Ignored while locked or rate-limited. */
    create: (input: TenantCreate) =>
      locked || retrySeconds > 0 ? Promise.resolve(undefined) : send(input),
    /** Repeats the request whose outcome is unknown, with the same body and key. */
    resend: () =>
      phase === 'uncertain' && pending.current
        ? send(pending.current)
        : Promise.resolve(undefined),
  };
};
