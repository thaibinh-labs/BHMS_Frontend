import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';

import { propertyQueryPolicy, hierarchyKeys } from '@/lib/query-keys';
import { server } from '@/testing/mocks/server';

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
  const key = hierarchyKeys.rooms(actor, propertyId, { status: 'available' });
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
