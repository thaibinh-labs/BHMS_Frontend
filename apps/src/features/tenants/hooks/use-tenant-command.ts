import type { ApiError } from '@/lib/api-error';
import { useSession } from '@/lib/session/session-provider';
import { useWriteCommand, type WriteOutcome } from '@/lib/write-command';

import {
  hasSensitiveValue,
  type TenantCreate,
  type TenantCreated,
} from '../api/tenant-contracts';
import { tenantRefreshPolicy } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';

import { tenantAuthority } from './use-tenant-write';

export type TenantCreateOutcome =
  | { created: TenantCreated; error?: never }
  | { created?: never; error: ApiError };

const asCreated = (
  outcome: WriteOutcome<TenantCreated> | undefined,
): TenantCreateOutcome | undefined =>
  outcome && (outcome.error ? outcome : { created: outcome.result });

/**
 * Tenant create for one Property. Authority is re-checked before the write. After an
 * unknown outcome the form stays locked and `resend` repeats the same body, so
 * `sendCreate` reuses the same Idempotency-Key and the server cannot create twice.
 */
export const useTenantCommand = (propertyId: string) => {
  const session = useSession();
  const write = useWriteCommand({
    resource: 'tenants:create',
    refreshPolicy: tenantRefreshPolicy(session.actor, propertyId),
  });

  return {
    phase: write.phase,
    error: write.error,
    retrySeconds: write.retrySeconds,
    locked: write.locked,
    blocked: write.blocked,
    busy: write.busy,
    /** A new create intent. Ignored while locked or rate-limited. */
    create: (input: TenantCreate) =>
      write
        .run(
          tenantAuthority(propertyId, { sensitive: hasSensitiveValue(input) }),
          () => tenantsApi.create(propertyId, input),
          { idempotent: true },
        )
        .then(asCreated),
    /** Repeats the request whose outcome is unknown, with the same body and key. */
    resend: () => write.resend<TenantCreated>().then(asCreated),
  };
};
