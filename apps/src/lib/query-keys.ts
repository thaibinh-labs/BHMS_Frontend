export const actorQueryKey = (
  actor: { id: string; accessVersion: string } | null,
  ...parts: unknown[]
) =>
  [
    'actor',
    actor?.id ?? 'anonymous',
    actor?.accessVersion ?? 'none',
    ...parts,
  ] as const;

export type QueryActor = Parameters<typeof actorQueryKey>[0];
type KeyedQuery = { queryKey: readonly unknown[] };
export const actorQueryParts = ({ queryKey }: KeyedQuery) => ({
  prefix: queryKey[0],
  actorId: queryKey[1],
  revision: queryKey[2],
  resource: queryKey[3],
  parentId: queryKey[4],
  childId: queryKey[5],
});
/** Access-changing refreshes include every revision for this actor, never other actors. */
export const actorRefreshPolicy =
  (actor: QueryActor) => (query: KeyedQuery) => {
    const key = actorQueryParts(query);
    return Boolean(actor && key.prefix === 'actor' && key.actorId === actor.id);
  };
export const actorRevisionPolicy = (actor: QueryActor) => (query: KeyedQuery) =>
  actorRefreshPolicy(actor)(query) &&
  actorQueryParts(query).revision === actor?.accessVersion;
export const hierarchyKeys = {
  properties: (actor: QueryActor, input: unknown) =>
    actorQueryKey(actor, 'properties', input),
  property: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'property', propertyId),
  access: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'property-access', propertyId),
  buildings: (actor: QueryActor, propertyId: string, input: unknown) =>
    actorQueryKey(actor, 'buildings', propertyId, input),
  building: (actor: QueryActor, propertyId: string, buildingId: string) =>
    actorQueryKey(actor, 'building', propertyId, buildingId),
  floors: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    input: unknown,
  ) => actorQueryKey(actor, 'floors', propertyId, buildingId, input),
  floor: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    floorId: string,
  ) => actorQueryKey(actor, 'floor', propertyId, buildingId, floorId),
};
export const usersKeys = {
  list: (actor: QueryActor, input: unknown) =>
    actorQueryKey(actor, 'users', input),
  account: (actor: QueryActor, userId: string) =>
    actorQueryKey(actor, 'user-account', userId),
  onboardingRoles: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, 'onboarding-roles', propertyId),
};
export const accessKeys = {
  scoped: (actor: QueryActor, propertyId: string | null, ...parts: unknown[]) =>
    actorQueryKey(actor, 'access', propertyId ?? 'global', ...parts),
  capabilities: (actor: QueryActor) => actorQueryKey(actor, 'capabilities'),
};
export const profileRefreshPolicy =
  (actor: QueryActor, userId: string) => (query: KeyedQuery) => {
    const key = actorQueryParts(query);
    return (
      actorRevisionPolicy(actor)(query) &&
      (key.resource === 'users' ||
        (key.resource === 'user-account' && key.parentId === userId) ||
        (key.resource === 'access' &&
          (key.childId === 'users' ||
            (key.childId === 'user' && query.queryKey[6] === userId))))
    );
  };
export const hierarchyRefreshPolicy =
  (actor: QueryActor, scope?: { propertyId: string; buildingId?: string }) =>
  (query: KeyedQuery) => {
    const key = actorQueryParts(query);
    if (
      !actorRevisionPolicy(actor)(query) ||
      ![
        'property',
        'properties',
        'property-access',
        'buildings',
        'building',
        'floors',
        'floor',
      ].includes(String(key.resource))
    )
      return false;
    if (!scope || key.resource === 'properties') return true;
    if (key.parentId !== scope.propertyId) return false;
    return (
      !scope.buildingId ||
      !['floors', 'floor'].includes(String(key.resource)) ||
      key.childId === scope.buildingId
    );
  };
