import { tenantsApi } from '../api/tenants';

import { useTenantWrite } from './use-tenant-write';

export type { TenantWriteOutcome as TenantLinkOutcome } from './use-tenant-write';

/** Link and unlink for one Property, on top of the shared Tenant write. */
export const useTenantLinkCommand = (propertyId: string) => {
  const write = useTenantWrite(propertyId, 'tenants:link');

  return {
    phase: write.phase,
    error: write.error,
    busy: write.busy,
    reset: write.reset,
    /** Owner only. */
    link: (tenantId: string, version: number) =>
      write.run({ owner: true }, () =>
        tenantsApi.link(propertyId, tenantId, version),
      ),
    endLink: (
      tenantId: string,
      input: { version: number; reason?: string | null },
    ) =>
      write.run({ leaving: tenantId }, () =>
        tenantsApi.endLink(propertyId, tenantId, input),
      ),
  };
};
