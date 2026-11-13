import type { HierarchyListInput } from '@/lib/api-contracts';
import {
  actorQueryKey,
  actorRevisionPolicy,
  queryDescriptor,
  type QueryActor,
} from '@/lib/query-keys';
import {
  normalizeRoomQueryFilters,
  type RoomQueryFilters,
} from '@/lib/room-query-filters';

const own = { module: 'properties' } as const;
type Input = Readonly<HierarchyListInput>;

/** Structure explorer reads are infinite pages; `view` keeps their cache shape apart. */
const structure = { view: 'structure' } as const;

export const propertyKeys = {
  properties: (actor: QueryActor, input: Input) =>
    actorQueryKey(actor, { ...own, resource: 'properties' }, input),
  propertyOptions: (actor: QueryActor) =>
    actorQueryKey(actor, { ...own, resource: 'properties', view: 'options' }),
  property: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, { ...own, resource: 'property', propertyId }),
  access: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, { ...own, resource: 'property-access', propertyId }),
  buildings: (actor: QueryActor, propertyId: string, input: Input) =>
    actorQueryKey(actor, { ...own, resource: 'buildings', propertyId }, input),
  structureBuildings: (actor: QueryActor, propertyId: string, input: Input) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'buildings', propertyId, ...structure },
      input,
    ),
  building: (actor: QueryActor, propertyId: string, buildingId: string) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'building',
      propertyId,
      buildingId,
    }),
  floors: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    input: Input,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'floors', propertyId, buildingId },
      input,
    ),
  structureFloors: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    input: Input,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'floors', propertyId, buildingId, ...structure },
      input,
    ),
  floor: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string,
    floorId: string,
  ) =>
    actorQueryKey(actor, {
      ...own,
      resource: 'floor',
      propertyId,
      buildingId,
      floorId,
    }),
  rooms: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<RoomQueryFilters>,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'rooms', propertyId },
      normalizeRoomQueryFilters(input),
    ),
  structureRooms: (
    actor: QueryActor,
    propertyId: string,
    input: Readonly<RoomQueryFilters>,
  ) =>
    actorQueryKey(
      actor,
      { ...own, resource: 'rooms', propertyId, ...structure },
      normalizeRoomQueryFilters(input),
    ),
  room: (actor: QueryActor, propertyId: string, roomId: string) =>
    actorQueryKey(actor, { ...own, resource: 'room', propertyId, roomId }),
  roomLocations: (
    actor: QueryActor,
    propertyId: string,
    buildingId: string | null,
    input?: Input,
  ) => {
    const descriptor = {
      ...own,
      resource: 'room-locations',
      propertyId,
      buildingId,
    } as const;

    return input
      ? actorQueryKey(actor, descriptor, input)
      : actorQueryKey(actor, descriptor);
  },
};

type KeyedQuery = { queryKey: readonly unknown[] };

/** Current-revision Properties reads, optionally limited to a Property or Building. */
export const hierarchyRefreshPolicy =
  (actor: QueryActor, scope?: { propertyId: string; buildingId?: string }) =>
  (query: KeyedQuery) => {
    const key = queryDescriptor(query);
    if (!actorRevisionPolicy(actor)(query) || key?.module !== own.module)
      return false;
    if (!scope || key.resource === 'properties') return true;
    if (key.propertyId !== scope.propertyId) return false;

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
    const key = queryDescriptor(query);

    return (
      actorRevisionPolicy(actor)(query) &&
      key?.module === 'audit' &&
      key.resource === 'events' &&
      (key.propertyId === propertyId || key.propertyId === null)
    );
  };
};

/** Paged Room workspace lists (not the Structure explorer). */
export const isRoomListKey = (query: KeyedQuery) => {
  const key = queryDescriptor(query);

  return key?.module === own.module && key.resource === 'rooms' && !key.view;
};

/** Every list the Structure explorer restores a position for. */
export const isStructureListKey = (query: KeyedQuery) => {
  const key = queryDescriptor(query);

  return (
    key?.module === own.module &&
    (key.resource === 'rooms' ||
      (key.view === 'structure' &&
        (key.resource === 'buildings' || key.resource === 'floors')))
  );
};
