import { tenantsApi } from '../api/tenants';

import { useTenantWrite } from './use-tenant-write';

export type { TenantWriteOutcome as TenantStatusOutcome } from './use-tenant-write';

/** Deactivate and reactivate for one Property, on top of the shared Tenant write. */
export const useTenantStatusCommand = (propertyId: string) => {
  const write = useTenantWrite(propertyId, 'tenants:status');

  return {
    phase: write.phase,
    error: write.error,
    busy: write.busy,
    reset: write.reset,
    deactivate: (
      tenantId: string,
      input: { reason: string; version: number },
    ) =>
      write.run({}, () =>
        tenantsApi.setStatus(propertyId, tenantId, false, input),
      ),
    reactivate: (
      tenantId: string,
      input: { reason: string; version: number },
    ) =>
      write.run({}, () =>
        tenantsApi.setStatus(propertyId, tenantId, true, input),
      ),
  };
};
