import type { HierarchyListInput, ListInput } from './api-contracts';
import {
  auditActorFiltersSchema,
  auditFiltersSchema,
  type AuditActorFilters,
  type AuditFilters,
} from './audit-search';
import {
  normalizeRoomQueryFilters,
  type RoomQueryFilters,
} from './room-query-filters';

export type { RoomQueryFilters } from './room-query-filters';

export type QueryActor = { id: string; accessVersion: string } | null;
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

export type QueryScope = { propertyId: string | null };

/**
 * Keys for new domains: the scope object sits at a fixed slot, so Property
 * policies match them without a per-domain decoder. Existing domains keep their keys.
 */
export const scopedQueryKey = <const Parts extends readonly unknown[]>(
  actor: QueryActor,
  domain: string,
  scope: QueryScope,
  ...parts: Parts
) => actorQueryKey(actor, domain, { propertyId: scope.propertyId }, ...parts);

export type ScopedQueryKey = ReturnType<
  typeof scopedQueryKey<readonly unknown[]>
>;

export const hierarchyKeys = {
  structureRooms: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<RoomQueryFilters>,
  ) =>
    actorQueryKey(
      actor,
      'structure-rooms',
      propertyId,
      normalizeRoomQueryFilters(input),
    ),
  structureBuildings: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<HierarchyListInput>,
  ) => actorQueryKey(actor, 'structure-buildings', propertyId, input),
  structureFloors: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    input: Readonly<HierarchyListInput>,
  ) => actorQueryKey(actor, 'structure-floors', propertyId, buildingId, input),
  rooms: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<RoomQueryFilters>,
  ) =>
    actorQueryKey(actor, 'rooms', propertyId, normalizeRoomQueryFilters(input)),
  room: (actor: QueryActor, propertyId: string, roomId: string) =>
    actorQueryKey(actor, 'room', propertyId, roomId),
  roomLocations: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string | null,
    input?: Readonly<HierarchyListInput>,
  ) =>
    input
      ? actorQueryKey(actor, 'room-locations', propertyId, buildingId, input)
      : actorQueryKey(actor, 'room-locations', propertyId, buildingId),
  properties: (actor: QueryActor, input: Readonly<HierarchyListInput>) =>
    actorQueryKey(actor, 'properties', input),
  propertyOptions: (actor: QueryActor) =>
    actorQueryKey(actor, 'properties', 'switcher-options'),
  property: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'property', propertyId),
  access: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'property-access', propertyId),
  buildings: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<HierarchyListInput>,
  ) => actorQueryKey(actor, 'buildings', propertyId, input),
  building: (actor: QueryActor, propertyId: string, buildingId: string) =>
    actorQueryKey(actor, 'building', propertyId, buildingId),
  floors: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    input: Readonly<HierarchyListInput>,
  ) => actorQueryKey(actor, 'floors', propertyId, buildingId, input),
  floor: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    floorId: string,
  ) => actorQueryKey(actor, 'floor', propertyId, buildingId, floorId),
};

export const usersKeys = {
  list: (actor: QueryActor, input: Readonly<ListInput>) =>
    actorQueryKey(actor, 'users', input),
  account: (actor: QueryActor, userId: string) =>
    actorQueryKey(actor, 'user-account', userId),
  onboardingRoles: (actor: QueryActor, propertyId: string) =>
    actorQueryKey(actor, 'onboarding-roles', propertyId),
};

export const accessKeys = {
  users: (
    actor: QueryActor,
    propertyId: string | null,
    input: Readonly<ListInput>,
  ) =>
    propertyId === null
      ? usersKeys.list(actor, input)
      : actorQueryKey(actor, 'access', propertyId, 'users', input),
  user: (actor: QueryActor, propertyId: string | null, userId: string) =>
    actorQueryKey(actor, 'access', propertyId ?? 'global', 'user', userId),
  member: (actor: QueryActor, propertyId: string | null, userId: string) =>
    actorQueryKey(actor, 'access', propertyId ?? 'global', 'member', userId),
  roles: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'access', propertyId ?? 'global', 'roles'),
  capabilities: (actor: QueryActor) => actorQueryKey(actor, 'capabilities'),
};

export type HierarchyQueryKey = ReturnType<
  (typeof hierarchyKeys)[keyof typeof hierarchyKeys]
>;

export const auditKeys = {
  events: (
    actor: QueryActor,
    propertyId: string | null,
    filters: Readonly<AuditFilters>,
    runId: string,
  ) =>
    actorQueryKey(
      actor,
      'audit',
      propertyId,
      'events',
      filters,
      runId,
      'nested-v1',
    ),
  actors: (
    actor: QueryActor,
    propertyId: string | null,
    filters: Readonly<AuditActorFilters>,
    runId: string,
  ) => actorQueryKey(actor, 'audit', propertyId, 'actors', filters, runId),
  detail: (actor: QueryActor, propertyId: string | null, eventId: string) =>
    actorQueryKey(actor, 'audit', propertyId, 'detail', eventId, 'neutral-v1'),
  filterOptions: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, 'audit', propertyId, 'filter-options'),
};

export type AuditQueryKey = ReturnType<
  (typeof auditKeys)[keyof typeof auditKeys]
>;
export type UsersQueryKey = ReturnType<
  (typeof usersKeys)[keyof typeof usersKeys]
>;
export type AccessQueryKey = ReturnType<
  (typeof accessKeys)[keyof typeof accessKeys]
>;
export type AppQueryKey =
  | HierarchyQueryKey
  | UsersQueryKey
  | AccessQueryKey
  | AuditQueryKey
  | ScopedQueryKey;

const isQueryScope = (value: unknown): value is QueryScope =>
  Boolean(value) &&
  typeof value === 'object' &&
  Object.keys(value as object).length === 1 &&
  ((value as QueryScope).propertyId === null ||
    typeof (value as QueryScope).propertyId === 'string');

/** Identity matching stays broad so authority changes also clear older/unknown resources. */
export const actorQueryIdentity = ({ queryKey }: KeyedQuery) =>
  queryKey[0] === 'actor' &&
  typeof queryKey[1] === 'string' &&
  typeof queryKey[2] === 'string'
    ? { actorId: queryKey[1], revision: queryKey[2] }
    : undefined;

const isListInput = (value: unknown, hierarchy = false): boolean => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;

  return Object.entries(value).every(([key, item]) => {
    if (item === undefined)
      return [
        'search',
        'page',
        'pageSize',
        ...(hierarchy ? ['status'] : []),
      ].includes(key);
    if (key === 'search') return typeof item === 'string';
    if (key === 'page' || key === 'pageSize') return typeof item === 'number';

    return (
      hierarchy &&
      key === 'status' &&
      (item === 'active' || item === 'inactive')
    );
  });
};

const isRoomFilters = (value: unknown): boolean => {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return false;

  return Object.entries(value).every(([key, item]) => {
    if (
      ![
        'buildingId',
        'floorId',
        'typeLabel',
        'status',
        'search',
        'availableOnly',
        'independentOnly',
        'page',
        'pageSize',
      ].includes(key)
    )
      return false;
    if (item === undefined) return true;
    if (key === 'availableOnly' || key === 'independentOnly')
      return typeof item === 'boolean';
    if (key === 'page' || key === 'pageSize')
      return (
        typeof item === 'number' &&
        Number.isSafeInteger(item) &&
        item > 0 &&
        (key !== 'pageSize' || item <= 100)
      );
    if (key === 'status')
      return ['available', 'inactive', 'occupied', 'pending_move_in'].includes(
        item as string,
      );

    return typeof item === 'string';
  });
};

/** All positional resource decoding is kept here; consumers use named identities. */
export const isAppQueryKey = (key: readonly unknown[]): key is AppQueryKey => {
  if (!actorQueryIdentity({ queryKey: key })) return false;
  const parent = typeof key[4] === 'string';
  const child = typeof key[5] === 'string';

  switch (key[3]) {
    case 'audit': {
      if (key[4] !== null && !parent) return false;
      if (key[5] === 'filter-options') return key.length === 6;
      if (key[5] === 'detail')
        return (
          key.length === 8 &&
          typeof key[6] === 'string' &&
          key[7] === 'neutral-v1'
        );
      if (
        typeof key[7] !== 'string' ||
        (key[5] === 'events'
          ? key.length !== 9 || key[8] !== 'nested-v1'
          : key.length !== 8)
      )
        return false;
      const parsed =
        key[5] === 'events'
          ? auditFiltersSchema.safeParse(key[6])
          : key[5] === 'actors'
            ? auditActorFiltersSchema.safeParse(key[6])
            : undefined;

      return Boolean(
        parsed?.success &&
          (parsed.data.propertyId === undefined ||
            parsed.data.propertyId === key[4]),
      );
    }

    case 'properties':
      return (
        key.length === 5 &&
        (key[4] === 'switcher-options' || isListInput(key[4], true))
      );
    case 'property':
    case 'property-access':
      return key.length === 5 && (parent || key[4] === null);
    case 'structure-buildings':
    case 'buildings':
      return key.length === 6 && parent && isListInput(key[5], true);
    case 'structure-rooms':
    case 'rooms':
      return key.length === 6 && parent && isRoomFilters(key[5]);
    case 'room':
      return key.length === 6 && parent && child;
    case 'room-locations':
      return (
        (key.length === 6 || (key.length === 7 && isListInput(key[6], true))) &&
        parent &&
        (child || key[5] === null)
      );
    case 'building':
      return key.length === 6 && parent && child;
    case 'structure-floors':
    case 'floors':
      return key.length === 7 && parent && child && isListInput(key[6], true);
    case 'floor':
      return key.length === 7 && parent && child && typeof key[6] === 'string';
    case 'users':
      return key.length === 5 && isListInput(key[4]);
    case 'user-account':
    case 'onboarding-roles':
      return key.length === 5 && parent;
    case 'capabilities':
      return key.length === 4;
    case 'access':
      if (!parent) return false;
      if (key[5] === 'roles') return key.length === 6;
      if (key[5] === 'users') return key.length === 7 && isListInput(key[6]);

      return (
        key.length === 7 &&
        (key[5] === 'user' || key[5] === 'member') &&
        typeof key[6] === 'string'
      );
    default:
      return typeof key[3] === 'string' && isQueryScope(key[4]);
  }
};

export const queryResource = ({ queryKey: key }: KeyedQuery) => {
  if (!isAppQueryKey(key)) return undefined;

  switch (key[3]) {
    case 'structure-rooms':
      return { resource: 'rooms', propertyId: key[4] } as const;
    case 'structure-buildings':
      return { resource: 'buildings', propertyId: key[4] } as const;
    case 'structure-floors':
      return {
        resource: 'floors',
        propertyId: key[4],
        buildingId: key[5],
      } as const;
    case 'audit':
      return {
        resource: 'audit',
        propertyId: key[4],
        target: key[5],
        eventId: key[5] === 'detail' ? key[6] : undefined,
      } as const;
    case 'properties':
    case 'users':
    case 'capabilities':
      return { resource: key[3] } as const;
    case 'property':
    case 'property-access':
    case 'buildings':
    case 'rooms':
    case 'room':
    case 'room-locations':
    case 'onboarding-roles':
      return { resource: key[3], propertyId: key[4] } as const;
    case 'building':
    case 'floors':
      return {
        resource: key[3],
        propertyId: key[4],
        buildingId: key[5],
      } as const;
    case 'floor':
      return {
        resource: key[3],
        propertyId: key[4],
        buildingId: key[5],
        floorId: key[6],
      } as const;
    case 'user-account':
      return { resource: key[3], userId: key[4] } as const;
    case 'access':
      return {
        resource: key[3],
        propertyId: key[4] === 'global' ? null : key[4],
        target: key[5],
        userId: key[5] === 'user' || key[5] === 'member' ? key[6] : undefined,
      } as const;
    default:
      return {
        resource: key[3] as string,
        propertyId: (key[4] as QueryScope).propertyId,
      } as const;
  }
};

/** Refreshes one new domain's queries, optionally only for one Property. */
export const moduleRefreshPolicy =
  (actor: QueryActor, domain: string, propertyId?: string | null) =>
  (query: KeyedQuery) => {
    if (!actorRevisionPolicy(actor)(query)) return false;
    const key = queryResource(query);

    return (
      key?.resource === domain &&
      (propertyId === undefined ||
        ('propertyId' in key && key.propertyId === propertyId))
    );
  };

export const actorRefreshPolicy = (actor: QueryActor) => (query: KeyedQuery) =>
  Boolean(actor && actorQueryIdentity(query)?.actorId === actor.id);

export const actorRevisionPolicy = (actor: QueryActor) => (query: KeyedQuery) =>
  actorRefreshPolicy(actor)(query) &&
  actorQueryIdentity(query)?.revision === actor?.accessVersion;

export const propertyQueryPolicy =
  (actor: QueryActor, propertyId: string) => (query: KeyedQuery) => {
    const key = queryResource(query);

    return (
      actorRefreshPolicy(actor)(query) &&
      Boolean(key && 'propertyId' in key && key.propertyId === propertyId)
    );
  };

export const accessMemberQuery = (
  queryKey: readonly unknown[],
  userId: string,
) => {
  const key = queryResource({ queryKey });

  return (
    key?.resource === 'access' &&
    key.target === 'member' &&
    key.userId === userId
  );
};

export const profileRefreshPolicy =
  (actor: QueryActor, userId: string) => (query: KeyedQuery) => {
    if (!actorRevisionPolicy(actor)(query)) return false;
    const key = queryResource(query);

    return (
      key?.resource === 'users' ||
      (key?.resource === 'user-account' && key.userId === userId) ||
      (key?.resource === 'access' &&
        (key.target === 'users' ||
          (key.target === 'user' && key.userId === userId)))
    );
  };

export const hierarchyRefreshPolicy =
  (actor: QueryActor, scope?: { propertyId: string; buildingId?: string }) =>
  (query: KeyedQuery) => {
    if (!actorRevisionPolicy(actor)(query)) return false;
    const key = queryResource(query);
    if (
      !key ||
      ![
        'properties',
        'property',
        'property-access',
        'buildings',
        'building',
        'floors',
        'floor',
        'rooms',
        'room',
        'room-locations',
      ].includes(key.resource)
    )
      return false;
    if (!scope || key.resource === 'properties') return true;
    if (!('propertyId' in key) || key.propertyId !== scope.propertyId)
      return false;

    return (
      !scope.buildingId ||
      (key.resource !== 'floors' && key.resource !== 'floor') ||
      key.buildingId === scope.buildingId
    );
  };

/** Room writes also affect the Property's recorded event history. */
export const roomRefreshPolicy = (actor: QueryActor, propertyId: string) => {
  const hierarchy = hierarchyRefreshPolicy(actor, { propertyId });

  return (query: KeyedQuery) => {
    if (hierarchy(query)) return true;
    const key = queryResource(query);

    return (
      actorRevisionPolicy(actor)(query) &&
      key?.resource === 'audit' &&
      (key.propertyId === propertyId || key.propertyId === null) &&
      key.target === 'events'
    );
  };
};
