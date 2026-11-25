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
  /** The Owner's list of Tenants not yet linked to this Property. */
  linkable: (actor: QueryActor, propertyId: string, input: TenantSearchKey) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'tenant-linkable', propertyId },
      input,
    ),
  tenant: (actor: QueryActor, propertyId: string, tenantId: string) =>
    actorQueryKey(actor, { ...own, resource: 'tenant', propertyId, tenantId }),
  /** Loaded apart from the profile, so one failing never hides the other. */
  contractRoles: (actor: QueryActor, propertyId: string, tenantId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'tenant-contract-roles',
      propertyId,
      tenantId,
    }),
  occupancies: (actor: QueryActor, propertyId: string, tenantId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'tenant-occupancies',
      propertyId,
      tenantId,
    }),
  /** The version is part of the key, so a replaced file is fetched again. */
  attachment: (
    actor: QueryActor,
    propertyId: string,
    tenantId: string,
    side: string,
    version: number,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'tenant-attachment', propertyId, tenantId },
      { side, version },
    ),
};

/** Current-revision Tenant reads at one Property. */
export const tenantRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'tenants', propertyId);
