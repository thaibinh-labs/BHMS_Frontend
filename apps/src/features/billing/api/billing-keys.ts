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
  /** Meter filters are not personal data, so the criteria sit in the key. */
  meterSearch: (
    actor: QueryActor,
    propertyId: string,
    input: { criteria: string; page: number },
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'meter-search', propertyId },
      input,
    ),
  meter: (actor: QueryActor, propertyId: string, meterId: string) =>
    actorQueryKey(actor, { ...own, resource: 'meter', propertyId, meterId }),
  periods: (actor: QueryActor, propertyId: string, page: number) =>
    actorQueryKey(actor, { ...own, resource: 'periods', propertyId }, { page }),
  sheet: (actor: QueryActor, propertyId: string, periodId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'reading-sheet',
      propertyId,
      periodId,
    }),
  charges: (actor: QueryActor, propertyId: string, periodId: string) =>
    actorQueryKey(actor, { ...own, resource: 'charges', propertyId, periodId }),
  contractServices: (
    actor: QueryActor,
    propertyId: string,
    contractId: string,
    month: string,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'contract-services', propertyId, contractId },
      { month },
    ),
  /** The Rooms offered when installing a Meter. */
  roomOptions: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, { ...own, resource: 'room-options', propertyId }),
};

/** Current-revision billing reads at one Property. */
export const billingRefreshPolicy = (actor: QueryActor, propertyId: string) =>
  moduleRefreshPolicy(actor, 'billing', propertyId);
