import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { propertyKeys } from '@/features/properties/api/property-keys';
import { api } from '@/lib/api-client';
import { translate } from '@/lib/i18n/instance';
import { propertyQueryPolicy } from '@/lib/query-keys';
import { server } from '@/testing/mocks/server';

import type { RoomListInput } from './room-contracts';
import { roomsApi } from './room-queries';

const propertyId = '123e4567-e89b-42d3-a456-426614174000';
const id = '123e4567-e89b-42d3-a456-426614174001';
const base = `/api/v1/properties/${propertyId}/rooms`;

const item = {
  id,
  propertyId,
  code: '101',
  typeLabel: 'Standard',
  area: null,
  currentRentalAmount: '9223372036854775807',
  capacity: 2,
  buildingId: null,
  floorId: null,
  status: 'available',
  version: 1,
};

const read = {
  ...item,
  propertyCode: 'P',
  propertyName: 'Property',
  buildingCode: null,
  buildingName: null,
  floorCode: null,
  floorName: null,
  currentOccupantCount: null,
};

test('all Room adapters use scoped routes, exact amounts and expected payloads', async () => {
  const calls: string[] = [];
  server.use(
    http.get(`*${base}`, ({ request }) => {
      calls.push(new URL(request.url).searchParams.get('status') ?? '');

      return HttpResponse.json({
        items: [read],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      });
    }),
    http.get(`*${base}/${id}`, () => HttpResponse.json(read)),
    http.post(`*${base}`, async ({ request }) => {
      calls.push(((await request.json()) as typeof item).currentRentalAmount);

      return HttpResponse.json(item, { status: 201 });
    }),
    http.put(`*${base}/${id}`, () => HttpResponse.json(item)),
    http.post(`*${base}/${id}/deactivate`, () =>
      HttpResponse.json({ ...item, status: 'inactive' }),
    ),
    http.post(`*${base}/${id}/reactivate`, () => HttpResponse.json(item)),
  );
  expect(
    (await roomsApi.list(propertyId, { status: 'available' })).items[0]
      .currentRentalAmount,
  ).toBe(item.currentRentalAmount);
  expect((await roomsApi.detail(propertyId, id)).id).toBe(id);
  const details = {
    typeLabel: 'Standard',
    area: null,
    currentRentalAmount: item.currentRentalAmount,
    capacity: 2,
    buildingId: null,
    floorId: null,
  };
  await roomsApi.create(propertyId, {
    ...details,
    code: '101',
    status: 'available',
  });
  await roomsApi.update(propertyId, id, { ...details, version: 1 });
  await roomsApi.deactivate(propertyId, id, { reason: 'reason', version: 1 });
  await roomsApi.reactivate(propertyId, id, { reason: 'reason', version: 1 });
  expect(calls).toEqual(['available', item.currentRentalAmount]);
});

test('Room query keys participate in property cancellation and remain actor-scoped', () => {
  const actor = { id: 'actor', accessVersion: '1' };
  const key = propertyKeys.rooms(actor, propertyId, { status: 'available' });
  expect(propertyQueryPolicy(actor, propertyId)({ queryKey: key })).toBe(true);
  expect(
    propertyQueryPolicy(
      { ...actor, id: 'other' },
      propertyId,
    )({ queryKey: key }),
  ).toBe(false);
  expect(propertyQueryPolicy(actor, id)({ queryKey: key })).toBe(false);
});

test('rejects a Room read from a different Property without leaking the payload', async () => {
  server.use(
    http.get(`*${base}/${id}`, () =>
      HttpResponse.json({ ...read, propertyId: id }),
    ),
  );
  await expect(roomsApi.detail(propertyId, id)).rejects.toMatchObject({
    code: 'invalid_response',
  });
});

const buildingId = '30000000-0000-4000-8000-000000000001';
const floorId = '40000000-0000-4000-8000-000000000001';
const nil = '00000000-0000-0000-0000-000000000000';
const page = { items: [read], totalCount: 1, page: 1, pageSize: 20 };

test('serializes true and omits false using the same normalization as Room keys', async () => {
  const queries: Record<string, string>[] = [];
  server.use(
    http.get(`*${base}`, ({ request }) => {
      queries.push(Object.fromEntries(new URL(request.url).searchParams));

      return HttpResponse.json(page);
    }),
  );
  await roomsApi.list(propertyId, {
    independentOnly: true,
    page: 2,
    pageSize: 1,
  });
  await roomsApi.list(propertyId, { independentOnly: false });
  await roomsApi.list(propertyId, {});
  await roomsApi.list(propertyId, { buildingId });
  await roomsApi.list(propertyId, { floorId });
  expect(queries).toStrictEqual([
    { independentOnly: 'true', page: '2', pageSize: '1' },
    {},
    {},
    { buildingId },
    { floorId },
  ]);
  const actor = { id: 'a', accessVersion: '1' };
  expect(
    propertyKeys.rooms(actor, propertyId, { independentOnly: false }),
  ).toStrictEqual(propertyKeys.rooms(actor, propertyId, {}));
});

test.each([
  { independentOnly: true, buildingId },
  { independentOnly: true, floorId },
  { independentOnly: true, buildingId, floorId },
  { independentOnly: 'true' },
  { buildingId: nil },
  { floorId: '' },
])('invalid list inputs never reach the transport: %j', async (input) => {
  const get = vi.spyOn(api, 'get');

  try {
    await expect(
      roomsApi.list(propertyId, input as RoomListInput),
    ).rejects.toThrow();
    expect(get).not.toHaveBeenCalled();
  } finally {
    get.mockRestore();
  }
});

test.each([
  { buildingId, floorId: null },
  { buildingId: null, floorId },
  { buildingId: nil, floorId },
])('invalid writes never reach the transport: %j', async (location) => {
  const post = vi.spyOn(api, 'post');
  const put = vi.spyOn(api, 'put');

  try {
    await expect(
      roomsApi.create(propertyId, {
        ...item,
        ...location,
        status: 'available',
      }),
    ).rejects.toThrow();
    await expect(
      roomsApi.update(propertyId, id, { ...item, ...location }),
    ).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  } finally {
    post.mockRestore();
    put.mockRestore();
  }
});

test('nil route identifiers cannot reach any Room transport', async () => {
  const get = vi.spyOn(api, 'get');
  const post = vi.spyOn(api, 'post');
  const put = vi.spyOn(api, 'put');

  try {
    await expect(roomsApi.list(nil, {})).rejects.toThrow();
    await expect(roomsApi.detail(propertyId, nil)).rejects.toThrow();
    await expect(
      roomsApi.create(nil, { ...item, status: 'available' }),
    ).rejects.toThrow();
    await expect(roomsApi.update(propertyId, nil, item)).rejects.toThrow();
    await expect(
      roomsApi.deactivate(nil, id, { reason: 'reason', version: 1 }),
    ).rejects.toThrow();
    await expect(
      roomsApi.reactivate(propertyId, nil, { reason: 'reason', version: 1 }),
    ).rejects.toThrow();
    expect(get).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  } finally {
    get.mockRestore();
    post.mockRestore();
    put.mockRestore();
  }
});

test.each([
  { buildingId, floorId: null },
  { buildingId: null, floorId },
  { buildingId: nil, floorId },
  { floorId: undefined },
])(
  'invalid response locations reject the entire read, list and mutation: %j',
  async (location) => {
    const invalidRead = { ...read, ...location };
    server.use(
      http.get(`*${base}`, () =>
        HttpResponse.json({
          ...page,
          items: [read, invalidRead],
          totalCount: 2,
        }),
      ),
      http.get(`*${base}/${id}`, () => HttpResponse.json(invalidRead)),
      http.post(`*${base}`, () =>
        HttpResponse.json({ ...item, ...location }, { status: 201 }),
      ),
      http.put(`*${base}/${id}`, () =>
        HttpResponse.json({ ...item, ...location }),
      ),
      http.post(`*${base}/${id}/deactivate`, () =>
        HttpResponse.json({ ...item, ...location }),
      ),
      http.post(`*${base}/${id}/reactivate`, () =>
        HttpResponse.json({ ...item, ...location }),
      ),
    );
    for (const result of [
      () => roomsApi.list(propertyId, {}),
      () => roomsApi.detail(propertyId, id),
      () => roomsApi.create(propertyId, { ...item, status: 'available' }),
      () => roomsApi.update(propertyId, id, item),
      () =>
        roomsApi.deactivate(propertyId, id, { reason: 'reason', version: 1 }),
      () =>
        roomsApi.reactivate(propertyId, id, { reason: 'reason', version: 1 }),
    ])
      await expect(result()).rejects.toEqual({
        kind: 'unexpected',
        status: null,
        code: 'invalid_response',
        title: translate('common:invalidResponseData'),
        fieldErrors: {},
      });
  },
);
