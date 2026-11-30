import type { ApiError } from '@/lib/api-error';
import { useSession } from '@/lib/session/session-provider';
import {
  useWriteCommand,
  type AuthorityRule,
  type WriteOutcome,
} from '@/lib/write-command';

import type {
  ContractCreate,
  ContractCreated,
  ContractParticipantsInput,
  ContractUpdateInput,
  ContractUpdated,
} from '../api/contract-contracts';
import { contractRefreshPolicy } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';

export type ContractCreateOutcome =
  | { created: ContractCreated; error?: never }
  | { created?: never; error: ApiError };

const atProperty = (
  propertyId: string,
  capability: 'contract.manage' | 'deposit.record',
): AuthorityRule => ({
  property: { id: propertyId, errorScope: 'caller' },
  allows: ({ can }) => can(capability),
});

const asCreated = (
  outcome: WriteOutcome<ContractCreated> | undefined,
): ContractCreateOutcome | undefined =>
  outcome && (outcome.error ? outcome : { created: outcome.result });

/**
 * Contract create for one Property. After an unknown outcome the form stays locked and
 * `resend` repeats the same body, so `sendCreate` reuses the same Idempotency-Key.
 */
export const useContractCreateCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'contracts:create',
    refreshPolicy: contractRefreshPolicy(session.actor, propertyId),
  });

  const create = async (input: ContractCreate, holderLives: boolean) => {
    const created = await contractsApi.create(propertyId, input);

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

    return created;
  };

  return {
    phase: write.phase,
    error: write.error,
    retrySeconds: write.retrySeconds,
    locked: write.locked,
    blocked: write.blocked,
    busy: write.busy,
    create: (input: ContractCreate, holderLives = false) =>
      write
        .run(
          atProperty(propertyId, 'contract.manage'),
          () => create(input, holderLives),
          { idempotent: true },
        )
        .then(asCreated),
    /** Repeats the request whose outcome is unknown, with the same body and key. */
    resend: () => write.resend<ContractCreated>().then(asCreated),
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

export type ContractExecOutcome<T> = WriteOutcome<T>;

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
  const session = useSession();
  const write = useWriteCommand({
    resource: 'contracts:write',
    refreshPolicy: contractRefreshPolicy(session.actor, propertyId),
    quiet: [
      'validation',
      'concurrency-conflict',
      'lifecycle-conflict',
      'duplicate-conflict',
    ],
  });

  const exec = <T>(
    capability: 'contract.manage' | 'deposit.record',
    work: () => Promise<T>,
  ) =>
    write.run(atProperty(propertyId, capability), work, { repeatable: true });

  const run = async (
    change: ContractWrite,
  ): Promise<ContractWriteOutcome | undefined> => {
    const outcome = await exec('contract.manage', () =>
      change.kind === 'update'
        ? contractsApi.update(propertyId, contractId, change.input)
        : change.kind === 'submit'
          ? contractsApi.submit(propertyId, contractId, change.version)
          : change.kind === 'revise'
            ? contractsApi.revise(propertyId, contractId, change.version)
            : contractsApi.saveParticipants(
                propertyId,
                contractId,
                change.input,
              ),
    );

    return outcome && (outcome.error ? outcome : { updated: outcome.result });
  };

  return {
    phase: write.phase,
    error: write.error,
    busy: write.busy,
    forbidden: write.forbidden,
    run,
    exec,
    clearError: write.reset,
  };
};
