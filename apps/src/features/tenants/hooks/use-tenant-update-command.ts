import type { ApiError } from '@/lib/api-error';

import {
  hasSensitiveValue,
  type TenantUpdate,
  type TenantUpdated,
} from '../api/tenant-contracts';
import { tenantsApi } from '../api/tenants';

import { useTenantWrite } from './use-tenant-write';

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
  const write = useTenantWrite(propertyId, 'tenants:update', [
    'validation',
    'duplicate-conflict',
    'concurrency-conflict',
  ]);

  return {
    phase: write.phase,
    error: write.error,
    busy: write.busy,
    locked: write.locked,
    update: async (
      input: TenantUpdate,
    ): Promise<TenantUpdateOutcome | undefined> => {
      const outcome = await write.run(
        { sensitive: hasSensitiveValue(input) },
        () => tenantsApi.update(propertyId, tenantId, input),
      );

      return outcome && (outcome.error ? outcome : { updated: outcome.done });
    },
  };
};
