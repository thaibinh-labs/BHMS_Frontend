// @vitest-environment node
import { QueryClient } from '@tanstack/react-query';

import { normalizeRoomQueryFilters } from '@/lib/room-query-filters';

import {
  hierarchyRefreshPolicy,
  isRoomListKey,
  isStructureListKey,
  propertyKeys,
  roomRefreshPolicy,
} from './property-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const old = { ...actor, accessVersion: 'old' };
const q = (queryKey: readonly unknown[]) => ({ queryKey });

test('Room false/omitted independent filters share a key without mutating input', () => {
  const input = Object.freeze({ independentOnly: false, page: 2 });
  const canonical = propertyKeys.rooms(actor, 'p', { page: 2 });
  expect(propertyKeys.rooms(actor, 'p', input)).toStrictEqual(canonical);
  expect(normalizeRoomQueryFilters(input)).toStrictEqual({ page: 2 });
  expect(input.independentOnly).toBe(false);
  expect(
    propertyKeys.rooms(actor, 'p', { independentOnly: true, page: 2 }),
  ).not.toEqual(canonical);
});

test('hierarchy refresh keeps its Property/Building dependency sets and Header options', () => {
  const match = (queryKey: readonly unknown[]) =>
    hierarchyRefreshPolicy(actor, { propertyId: 'p', buildingId: 'b' })(
      q(queryKey),
    );

  for (const key of [
    propertyKeys.properties(actor, {}),
    propertyKeys.propertyOptions(actor),
    propertyKeys.property(actor, 'p'),
    propertyKeys.access(actor, 'p'),
    propertyKeys.buildings(actor, 'p', {}),
    propertyKeys.building(actor, 'p', 'other'),
    propertyKeys.floors(actor, 'p', 'b', {}),
    propertyKeys.floor(actor, 'p', 'b', 'f'),
    propertyKeys.rooms(actor, 'p', {}),
    propertyKeys.room(actor, 'p', 'r'),
    propertyKeys.roomLocations(actor, 'p', 'b', { pageSize: 50 }),
  ])
    expect(match(key)).toBe(true);
  for (const key of [
    propertyKeys.property(actor, 'other'),
    propertyKeys.property(old, 'p'),
    propertyKeys.floor(actor, 'p', 'other', 'f'),
    propertyKeys.floors(actor, 'p', 'other', {}),
  ])
    expect(match(key)).toBe(false);
  expect(
    hierarchyRefreshPolicy(actor)(q(propertyKeys.floor(actor, 'x', 'y', 'f'))),
  ).toBe(true);
});

test('Room refresh adds this Property and global Audit events only', () => {
  const match = roomRefreshPolicy(actor, 'p');
  const audit = (propertyId: string | null, resource = 'events') =>
    q(['actor', 'a', 'v1', { module: 'audit', resource, propertyId }]);
  expect(match(q(propertyKeys.room(actor, 'p', 'r')))).toBe(true);
  expect(match(audit('p'))).toBe(true);
  expect(match(audit(null))).toBe(true);
  expect(match(audit('other'))).toBe(false);
  expect(match(audit('p', 'detail'))).toBe(false);
  expect(
    match(
      q([
        'actor',
        'a',
        'v1',
        { module: 'access', resource: 'roles', propertyId: 'p' },
      ]),
    ),
  ).toBe(false);
});

test('Structure infinite families stay apart from paged lists but share refresh', async () => {
  const client = new QueryClient();
  const input = { independentOnly: true, page: 1, pageSize: 20 };
  const rooms = propertyKeys.structureRooms(actor, 'p', input);
  const buildings = propertyKeys.structureBuildings(actor, 'p', input);
  const floors = propertyKeys.structureFloors(actor, 'p', 'b', input);
  const ordinary = propertyKeys.rooms(actor, 'p', input);
  expect(rooms).not.toEqual(ordinary);

  try {
    client.setQueryData(ordinary, { items: [], totalCount: 0 });
    for (const key of [rooms, buildings, floors])
      client.setQueryData(key, { pages: [], pageParams: [] });
    await client.invalidateQueries({
      predicate: hierarchyRefreshPolicy(actor, {
        propertyId: 'p',
        buildingId: 'b',
      }),
    });
    for (const key of [rooms, buildings, floors, ordinary])
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryData(ordinary)).toEqual({ items: [], totalCount: 0 });
  } finally {
    client.clear();
  }
});

test('position caches react only to their own list families', () => {
  const rooms = q(propertyKeys.rooms(actor, 'p', {}));
  const structureRooms = q(propertyKeys.structureRooms(actor, 'p', {}));
  const buildings = q(propertyKeys.buildings(actor, 'p', {}));
  const structureFloors = q(propertyKeys.structureFloors(actor, 'p', 'b', {}));
  expect(isRoomListKey(rooms)).toBe(true);
  expect(isRoomListKey(structureRooms)).toBe(false);
  for (const key of [rooms, structureRooms, structureFloors])
    expect(isStructureListKey(key)).toBe(true);
  expect(isStructureListKey(buildings)).toBe(false);
});
