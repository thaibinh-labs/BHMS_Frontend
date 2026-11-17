import {
  actorQueryKey,
  moduleRefreshPolicy,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'tenants' } as const;

/**
 * Search criteria are personal data, so they never enter a key. A key holds
 * `criteria: 'none'` for the unfiltered list, or an opaque per-submission id.
 */
export type TenantSearchKey = { criteria: 'none' | number; page: number };

export const tenantKeys = {
  search: (actor: QueryActor, propertyId: string, input: TenantSearchKey) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'tenant-search', propertyId },
      input,
    ),
  tenant: (actor: QueryActor, propertyId: string, tenantId: string) =>
    actorQueryKey(actor, { ...own, resource: 'tenant', propertyId, tenantId }),
};

/** Current-revision Tenant reads at one Property. */
export const tenantRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'tenants', propertyId);
