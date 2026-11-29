import type { ApiError } from '@/lib/api-error';
import { queryDescriptor } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import {
  useWriteCommand,
  type AuthorityRule,
  type WriteOutcome,
} from '@/lib/write-command';

import type { TenantUpdated } from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';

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

/** Every Tenant write needs `tenant.manage` at the Property, plus what the write touches. */
export const tenantAuthority = (
  propertyId: string,
  { owner, sensitive }: TenantWriteNeeds,
): AuthorityRule => ({
  property: { id: propertyId, errorScope: 'caller' },
  allows: ({ actor, can }) =>
    can('tenant.manage') &&
    (!sensitive || can('tenant.sensitive.read')) &&
    (!owner || actor.hasGlobalPropertyAccess),
});

/**
 * One write to a Tenant at one Property: authority is re-checked first, a committed write
 * refreshes the Tenant queries, and failures are classified for the dialog or panel to show.
 * Every Tenant write carries the Tenant version, so a repeat is a stale version and needs no
 * idempotency key.
 */
export const useTenantWrite = (
  propertyId: string,
  resource: string,
  quiet: readonly ApiError['kind'][] = [
    'validation',
    'concurrency-conflict',
    'lifecycle-conflict',
  ],
) => {
  const session = useSession();
  const write = useWriteCommand({
    resource,
    refreshPolicy: tenantRefreshPolicy(session.actor, propertyId),
    quiet,
  });

  const run = async (
    needs: TenantWriteNeeds,
    work: () => Promise<TenantUpdated>,
  ): Promise<TenantWriteOutcome | undefined> => {
    const outcome: WriteOutcome<TenantUpdated> | undefined = await write.run(
      tenantAuthority(propertyId, needs),
      work,
      {
        // A Tenant that left the Property would answer 404, which reads as a failed refresh.
        exclude: needs.leaving
          ? (query) => queryDescriptor(query)?.tenantId === needs.leaving
          : undefined,
      },
    );

    return outcome && (outcome.error ? outcome : { done: outcome.result });
  };

  return {
    phase: write.phase,
    error: write.error,
    busy: write.busy,
    locked: write.locked,
    run,
    /** A failed attempt can be tried again after the user changes something. */
    reset: write.reset,
    /** A saved write is done: the next one needs a fresh mount or an explicit `settle`. */
    settle: write.settle,
  };
};
