/**
 * Query key scheme: `['actor', actorId, revision, descriptor, ...params]`.
 *
 * The descriptor names the owning module, the resource and its parents, so
 * refresh policies match named fields instead of tuple positions. Each feature
 * owns its factory in `features/<name>/api/<name>-keys.ts`; this file holds the
 * shared shape and the actor/revision/Property policies.
 */
export type QueryActor = { id: string; accessVersion: string } | null;

export type QueryDescriptor = {
  module:
    | 'properties'
    | 'users'
    | 'access'
    | 'audit'
    | 'tenants'
    | 'contracts'
    | 'billing'
    | 'invoices'
    | 'reports'
    | 'search';
  resource: string;
  view?: string;
  propertyId?: string | null;
  buildingId?: string | null;
  floorId?: string;
  roomId?: string;
  tenantId?: string;
  contractId?: string;
  attachmentId?: string;
  meterId?: string;
  periodId?: string;
  invoiceId?: string;
  paymentId?: string;
  userId?: string;
  eventId?: string;
};

export type ActorQueryKey<
  Parts extends readonly unknown[] = readonly unknown[],
> = readonly ['actor', string, string, ...Parts];
type KeyedQuery = { queryKey: readonly unknown[] };

export const actorQueryKey = <const Parts extends readonly unknown[]>(
  actor: QueryActor,
  ...parts: Parts
): ActorQueryKey<Parts> => [
  'actor',
  actor?.id ?? 'anonymous',
  actor?.accessVersion ?? 'none',
  ...parts,
];

/** Identity matching stays broad so authority changes also clear older/unknown resources. */
export const actorQueryIdentity = ({ queryKey }: KeyedQuery) =>
  queryKey[0] === 'actor' &&
  typeof queryKey[1] === 'string' &&
  typeof queryKey[2] === 'string'
    ? { actorId: queryKey[1], revision: queryKey[2] }
    : undefined;

export const queryDescriptor = (query: KeyedQuery) => {
  const descriptor = query.queryKey[3] as Partial<QueryDescriptor> | undefined;

  return actorQueryIdentity(query) &&
    descriptor &&
    typeof descriptor === 'object' &&
    typeof descriptor.module === 'string' &&
    typeof descriptor.resource === 'string'
    ? (descriptor as QueryDescriptor)
    : undefined;
};

export const actorRefreshPolicy = (actor: QueryActor) => (query: KeyedQuery) =>
  Boolean(actor && actorQueryIdentity(query)?.actorId === actor.id);

export const actorRevisionPolicy = (actor: QueryActor) => (query: KeyedQuery) =>
  actorRefreshPolicy(actor)(query) &&
  actorQueryIdentity(query)?.revision === actor?.accessVersion;

/** Current-revision reads of one module, optionally only for one Property. */
export const moduleRefreshPolicy =
  (
    actor: QueryActor,
    module: QueryDescriptor['module'],
    propertyId?: string | null,
  ) =>
  (query: KeyedQuery) => {
    const key = queryDescriptor(query);

    return (
      actorRevisionPolicy(actor)(query) &&
      key?.module === module &&
      (propertyId === undefined || key.propertyId === propertyId)
    );
  };

/** Every Property-scoped read of this actor, in any module. */
export const propertyQueryPolicy =
  (actor: QueryActor, propertyId: string) => (query: KeyedQuery) =>
    actorRefreshPolicy(actor)(query) &&
    queryDescriptor(query)?.propertyId === propertyId;
