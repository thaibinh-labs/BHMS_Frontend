// @vitest-environment node
import { expect, test } from 'vitest';

import { legacyRoomListHref } from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { parseRoomListFilters } from '@/features/properties/navigation/room-list-scope';

const p = '10000000-0000-4000-8000-000000000001';
const b = '30000000-0000-4000-8000-000000000001';
const f = '40000000-0000-4000-8000-000000000001';

test('Room filtering is independent from hierarchy filtering', () => {
  expect(
    parseRoomListFilters(
      '?q=Building&status=inactive&page=4&roomQ=101&roomStatus=available&roomPage=2',
      { kind: 'building', propertyId: p, buildingId: b },
    ),
  ).toEqual({
    valid: true,
    input: {
      search: '101',
      status: 'available',
      page: 2,
      pageSize: 20,
      buildingId: b,
    },
  });
});

test('route scope cannot be broadened by optional filters', () => {
  expect(
    parseRoomListFilters(`?roomBuildingId=${p}`, {
      kind: 'building',
      propertyId: p,
      buildingId: b,
    }).valid,
  ).toBe(false);
  expect(
    parseRoomListFilters(`?roomFloorId=${p}`, {
      kind: 'floor',
      propertyId: p,
      buildingId: b,
      floorId: f,
    }).valid,
  ).toBe(false);
  expect(
    parseRoomListFilters('', {
      kind: 'floor',
      propertyId: p,
      buildingId: b,
      floorId: f,
    }).input,
  ).toMatchObject({ buildingId: b, floorId: f });
});

test('duplicate and malformed criteria stay invalid; contradictory availability remains an AND query', () => {
  for (const query of [
    '?roomQ=a&roomQ=b',
    '?roomPage=0',
    '?roomBuildingId=invalid',
    '?roomAvailableOnly=maybe',
  ])
    expect(
      parseRoomListFilters(query, { kind: 'property', propertyId: p }).valid,
    ).toBe(false);
  expect(
    parseRoomListFilters('?roomStatus=occupied&roomAvailableOnly=true', {
      kind: 'property',
      propertyId: p,
    }),
  ).toMatchObject({
    valid: true,
    input: { status: 'occupied', availableOnly: true },
  });
});

test('legacy lists translate to Property tabs while preserving safe return destinations', () => {
  const target = legacyRoomListHref(
    p,
    `?propertyId=${p}&buildingId=${b}&q=101&page=2`,
  )!;
  expect(target).toContain('tab=rooms');
  expect(target).toContain(`roomBuildingId=${b}`);
  expect(target).toContain('roomQ=101');
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(target)}`, '/', p),
  ).toBe(target);
  expect(
    propertyReturnHref(`?returnTo=${encodeURIComponent(target)}`, '/', b),
  ).toBe('/');
  expect(legacyRoomListHref(p, '?page=0')).toBeNull();
});
