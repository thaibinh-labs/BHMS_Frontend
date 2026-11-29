// Read-only collaboration surface for Contracts. Commands remain Tenant-owned.
import { tenantsApi } from './api/tenants';

export type { TenantSummary } from './api/tenant-contracts';

export const searchTenants = tenantsApi.search;
export { tenantCreateHref } from './lib/tenant-links';
export { useTenantContracts } from './hooks/use-tenant-contracts';
