import { env } from '@/config/env';
import { apiRoutes } from '@/lib/api-routes';

import {
  fixtureIds,
  mockBuildings,
  mockFloors,
  mockRooms,
  resetAccessFixtures,
} from './access-fixtures';
import { createRoomHandlers } from './room-handlers';
import { server } from './server';

const propertyId = fixtureIds.propertyA;
const buildingId = '30000000-0000-4000-8000-000000000001';
const floorId = '40000000-0000-4000-8000-000000000001';
const otherFloorId = '40000000-0000-4000-8000-000000000002';
const nil = '00000000-0000-0000-0000-000000000000';

const input = {
  code: 'NEW',
  typeLabel: 'Standard',
  area: null,
  currentRentalAmount: '9223372036854775807',
  capacity: 2,
  status: 'available' as const,
};

const collection = `${env.API_URL}${apiRoutes.rooms.collection(propertyId)}`;

const write = (body: object, id?: string) =>
  fetch(id ? `${collection}/${id}` : collection, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  resetAccessFixtures();
  // Raw HTTP cases deliberately bypass roomsApi and its client-side validators.
  server.use(...createRoomHandlers(() => 'Owner'));
  for (const [id, code] of [
    [floorId, 'F1'],
    [otherFloorId, 'F2'],
  ])
    mockFloors.push({
      id,
      code,
      name: code,
      propertyId,
      buildingId,
      status: 'active',
      version: 1,
      displayOrder: null,
    });
  const locations = [
    { code: 'A01', buildingId, floorId },
    { code: 'A02', buildingId: null, floorId: null },
    { code: 'A03', buildingId, floorId: otherFloorId },
    { code: 'A04', buildingId: null, floorId: null },
    {
      code: 'A05',
      buildingId: null,
      floorId: null,
      status: 'inactive' as const,
    },
  ];
  mockRooms.push(
    ...locations.map((room, index) => ({
      ...input,
      id: `50000000-0000-4000-8000-00000000000${index + 1}`,
      propertyId,
      version: 1,
      ...room,
    })),
  );
  mockRooms.push({
    ...mockRooms[1],
    id: '50000000-0000-4000-8000-000000000009',
    propertyId: fixtureIds.propertyB,
    code: 'A00',
  });
});

test('independent filtering precedes totalCount and pagination within the Property', async () => {
  const response = await fetch(
    `${collection}?independentOnly=true&page=2&pageSize=1`,
  );
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    items: [{ code: 'A04', buildingId: null, floorId: null }],
    totalCount: 3,
    page: 2,
    pageSize: 1,
  });
  const filtered = await fetch(
    `${collection}?independentOnly=true&availableOnly=true&typeLabel=Standard&search=a0`,
  );
  const body = await filtered.json();
  expect(body.items.map((room: { code: string }) => room.code)).toEqual([
    'A02',
    'A04',
  ]);
  expect(body.totalCount).toBe(2);
});

test('false and omission return all scoped Rooms, including located Rooms', async () => {
  const omitted = await (await fetch(collection)).json();
  const explicitFalse = await (
    await fetch(`${collection}?independentOnly=false`)
  ).json();
  expect(explicitFalse).toEqual(omitted);
  expect(omitted.items.map((room: { code: string }) => room.code)).toEqual([
    'A01',
    'A02',
    'A03',
    'A04',
    'A05',
  ]);
  expect(omitted.totalCount).toBe(5);
});

test('Building-only and Floor-only list filters remain valid and combine with AND', async () => {
  const building = await (
    await fetch(`${collection}?buildingId=${buildingId}&independentOnly=false`)
  ).json();
  expect(building.items.map((room: { code: string }) => room.code)).toEqual([
    'A01',
    'A03',
  ]);
  expect(building.totalCount).toBe(2);
  const floor = await (await fetch(`${collection}?floorId=${floorId}`)).json();
  expect(floor.items.map((room: { code: string }) => room.code)).toEqual([
    'A01',
  ]);
  const mismatch = await (
    await fetch(
      `${collection}?buildingId=${fixtureIds.propertyB}&floorId=${floorId}`,
    )
  ).json();
  expect(mismatch).toMatchObject({ items: [], totalCount: 0 });
});

test.each([
  `buildingId=${buildingId}`,
  `floorId=${floorId}`,
  `buildingId=${buildingId}&floorId=${floorId}`,
])(
  'contradictory independent filter reports the backend field: %s',
  async (location) => {
    const response = await fetch(
      `${collection}?independentOnly=true&${location}`,
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: 'validation_failed',
      errors: { IndependentOnly: [expect.any(String)] },
    });
  },
);

test.each([
  'independentOnly=maybe',
  'independentOnly=1',
  'independentOnly=',
  'availableOnly=invalid',
  'independentOnly=true&independentOnly=false',
])(
  'malformed boolean binding returns safe generic validation: %s',
  async (query) => {
    const response = await fetch(`${collection}?${query}`);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.code).toBe('validation_failed');
    expect(body.errors).toBeUndefined();
  },
);

test.each([
  { location: { buildingId, floorId: null }, field: 'FloorId' },
  { location: { buildingId: null, floorId }, field: 'FloorId' },
  { location: { buildingId }, field: 'FloorId' },
  { location: { floorId }, field: 'FloorId' },
  { location: { buildingId: nil, floorId }, field: 'BuildingId' },
  { location: { buildingId, floorId: nil }, field: 'FloorId' },
  { location: { buildingId: '', floorId }, field: 'BuildingId' },
])(
  'invalid raw create/update does not mutate fixtures: $location',
  async ({ location, field }) => {
    const before = structuredClone(mockRooms);

    for (const target of [undefined, mockRooms[0].id]) {
      const response = await write(
        { ...input, ...location, version: 1 },
        target,
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        code: 'validation_failed',
        errors: { [field]: [expect.any(String)] },
      });
      expect(mockRooms).toEqual(before);
    }
  },
);

test.each([{ buildingId: null, floorId: null }, { buildingId, floorId }, {}])(
  'raw creation accepts both valid locations, including omitted independent IDs: %j',
  async (location) => {
    const response = await write({ ...input, ...location });
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      code: 'NEW',
      propertyId,
      currentRentalAmount: '9223372036854775807',
      buildingId: 'buildingId' in location ? location.buildingId : null,
      floorId: 'floorId' in location ? location.floorId : null,
    });
    expect(mockRooms).toHaveLength(7);
  },
);

test('omitted update locations clear a valid pair', async () => {
  const response = await write({ ...input, version: 1 }, mockRooms[0].id);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    buildingId: null,
    floorId: null,
    version: 2,
  });
});

test('paired writes still validate ancestor membership and activity', async () => {
  const missing = await write({
    ...input,
    buildingId,
    floorId: fixtureIds.propertyB,
  });
  expect(missing.status).toBe(404);
  mockBuildings[0].status = 'inactive';
  const inactive = await write({ ...input, buildingId, floorId });
  expect(inactive.status).toBe(409);
  expect(await inactive.json()).toMatchObject({ code: 'lifecycle_conflict' });
  expect(mockRooms).toHaveLength(6);
});
