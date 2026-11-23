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

import type {
  ContractCreate,
  ContractCreated,
  ContractParticipantsInput,
  ContractUpdateInput,
  ContractUpdated,
} from '../api/contract-contracts';
import { contractRefreshPolicy } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';

type Phase =
  | 'idle'
  | 'submitting'
  | 'saved'
  | 'rejected'
  | 'uncertain'
  | 'forbidden';

export type ContractCreateOutcome =
  | { created: ContractCreated; error?: never }
  | { created?: never; error: ApiError };

// No response, a server failure, or a retry racing the first attempt: the Contract may
// exist, so the form stays locked and the resend reuses the same Idempotency-Key.
const isUncertain = (error: ApiError) =>
  error.status === null ||
  error.status >= 500 ||
  error.kind === 'concurrency-conflict';

/** Re-checks the caller's authority at the Property just before a write. */
const useAuthorize = (propertyId: string) => {
  const t = useTranslate();
  const session = useSession();
  const context = usePropertyContext();

  return async (capability: string) => {
    const { actor, access } = await context.revalidateAuthority({
      errorScope: 'caller',
    });
    if (
      !actor.isActive ||
      actor.id !== session.actor?.id ||
      access?.propertyId !== propertyId ||
      !access.effectiveCapabilities.includes(capability)
    )
      throw createApiError('forbidden', {
        status: 403,
        title: t('common:actionNotPermitted'),
      });
  };
};

const useRefresh = (propertyId: string, resource: string) => {
  const session = useSession();
  const client = useQueryClient();
  const ownsQuery = contractRefreshPolicy(session.actor, propertyId);

  return useOperationFeedback({
    actorId: session.actor?.id,
    resource,
    refresh: () =>
      withQueryFeedbackOwner(client, ownsQuery, () =>
        invalidateQueriesAndWait(client, ownsQuery),
      ),
  });
};

/**
 * Contract create for one Property. After an unknown outcome the form stays locked and
 * `resend` repeats the same body, so `sendCreate` reuses the same Idempotency-Key.
 */
export const useContractCreateCommand = (propertyId: string) => {
  const t = useTranslate();
  const session = useSession();
  const authorize = useAuthorize(propertyId);
  const feedback = useRefresh(propertyId, 'contracts:create');

  const running = useRef(false);
  const pending = useRef<{ input: ContractCreate; holderLives: boolean }>();
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ApiError>();
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now);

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

  const send = async (
    input: ContractCreate,
    holderLives: boolean,
  ): Promise<ContractCreateOutcome | undefined> => {
    if (running.current) return;
    running.current = true;
    setPhase('submitting');
    setError(undefined);
    let sent = false;

    try {
      await authorize('contract.manage');
      sent = true;
      pending.current = { input, holderLives };
      const created = await contractsApi.create(propertyId, input);

      pending.current = undefined;
      // The common case is one person renting alone. The Contract already exists, so a
      // failure here only leaves the "at least one occupant" task open on the detail.
      if (holderLives)
        await contractsApi
          .saveParticipants(propertyId, created.id, {
            primaryContractHolderTenantId: input.primaryContractHolderTenantId,
            coTenantIds: [],
            occupants: [
              {
                tenantId: input.primaryContractHolderTenantId,
                plannedStartDate: input.startDate,
              },
            ],
            version: created.version,
          })
          .catch(() => undefined);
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

      // Field errors are shown in the form; the rest get a notification.
      if (!uncertain && failure.kind !== 'validation')
        notifyApiError(
          failure,
          { actorId: session.actor?.id, resource: 'contracts:create' },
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
    busy: phase === 'submitting' || phase === 'saved',
    create: (input: ContractCreate, holderLives = false) =>
      locked || retrySeconds > 0
        ? Promise.resolve(undefined)
        : send(input, holderLives),
    /** Repeats the request whose outcome is unknown, with the same body and key. */
    resend: () =>
      phase === 'uncertain' && pending.current
        ? send(pending.current.input, pending.current.holderLives)
        : Promise.resolve(undefined),
  };
};

export type ContractWrite =
  | { kind: 'update'; input: ContractUpdateInput }
  | { kind: 'submit'; version: number }
  | { kind: 'revise'; version: number }
  | { kind: 'participants'; input: ContractParticipantsInput };

export type ContractWriteOutcome =
  | { updated: ContractUpdated; error?: never }
  | { updated?: never; error: ApiError };

export type ContractExecOutcome<T> =
  | { result: T; error?: never }
  | { result?: never; error: ApiError };

/**
 * Writes on one Contract. The `version` in the body makes a repeat safe: a second send
 * is a stale version, so no Idempotency-Key is needed and an unknown outcome is settled
 * by reloading. No status or money is shown before the response arrives. `exec` runs
 * any write after re-checking the capability; `run` is the draft's own set of writes.
 */
export const useContractWriteCommand = (
  propertyId: string,
  contractId: string,
) => {
  const t = useTranslate();
  const session = useSession();
  const authorize = useAuthorize(propertyId);
  const feedback = useRefresh(propertyId, 'contracts:write');

  const running = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<ApiError>();

  const exec = async <T>(
    capability: 'contract.manage' | 'deposit.record',
    work: () => Promise<T>,
  ): Promise<ContractExecOutcome<T> | undefined> => {
    if (running.current || phase === 'forbidden') return;
    running.current = true;
    setPhase('submitting');
    setError(undefined);

    try {
      await authorize(capability);
      const result = await work();

      setPhase('saved');
      await feedback.afterSave();
      setPhase('idle');

      return { result };
    } catch (cause) {
      const failure = normalizeFeedbackError(cause, t);
      setError(failure);
      setPhase(failure.kind === 'forbidden' ? 'forbidden' : 'rejected');

      // Field and conflict errors are shown in place; the rest get a notification.
      if (
        failure.kind !== 'validation' &&
        failure.kind !== 'concurrency-conflict' &&
        failure.kind !== 'lifecycle-conflict' &&
        failure.kind !== 'duplicate-conflict'
      )
        notifyApiError(
          failure,
          { actorId: session.actor?.id, resource: 'contracts:write' },
          t,
        );

      return { error: failure };
    } finally {
      running.current = false;
    }
  };

  const run = async (
    write: ContractWrite,
  ): Promise<ContractWriteOutcome | undefined> => {
    const outcome = await exec('contract.manage', () =>
      write.kind === 'update'
        ? contractsApi.update(propertyId, contractId, write.input)
        : write.kind === 'submit'
          ? contractsApi.submit(propertyId, contractId, write.version)
          : write.kind === 'revise'
            ? contractsApi.revise(propertyId, contractId, write.version)
            : contractsApi.saveParticipants(
                propertyId,
                contractId,
                write.input,
              ),
    );

    return outcome && (outcome.error ? outcome : { updated: outcome.result });
  };

  return {
    phase,
    error,
    busy: phase === 'submitting' || phase === 'saved',
    forbidden: phase === 'forbidden',
    run,
    exec,
    clearError: () => {
      setError(undefined);
      setPhase((current) => (current === 'rejected' ? 'idle' : current));
    },
  };
};
