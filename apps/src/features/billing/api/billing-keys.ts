import {
  actorQueryKey,
  moduleRefreshPolicy,
  type QueryActor,
} from '@/lib/query-keys';

const own = { module: 'billing' } as const;

export const billingKeys = {
  /** Services come as one list with their series and versions; it is small. */
  services: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, { ...own, resource: 'services', propertyId }),
};

/** Current-revision billing reads at one Property. */
export const billingRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'billing', propertyId);
