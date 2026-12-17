// @vitest-environment node
import { describe, expect, test } from 'vitest';

import {
  parseRoom,
  roomAreaSchema,
  roomCreateSchema,
  roomListInputSchema,
  roomMutationSchema,
  roomReadSchema,
  roomRentSchema,
  roomUpdateSchema,
} from './room-contracts';

const propertyId = '123e4567-e89b-42d3-a456-426614174000';
const id = '123e4567-e89b-42d3-a456-426614174001';

const item = {
  id,
  propertyId,
  code: '101',
  typeLabel: 'Standard',
  area: null,
  currentRentalAmount: '9223372036854775807',
  capacity: '2',
  buildingId: null,
  floorId: null,
  status: 'available',
  version: '1',
};

describe('Room contracts', () => {
  test('preserves exact Int64 and rejects unsafe or out-of-range values', () => {
    expect(roomRentSchema.parse('9223372036854775807')).toBe(
      '9223372036854775807',
    );
    expect(roomRentSchema.parse(0)).toBe('0');
    expect(roomRentSchema.safeParse('9223372036854775808').success).toBe(false);
    expect(roomRentSchema.safeParse(9007199254740992).success).toBe(false);
    expect(roomRentSchema.safeParse('-1').success).toBe(false);
  });
  test('enforces exact area precision and hierarchy', () => {
    expect(roomAreaSchema.parse('99999999.99')).toBe('99999999.99');
    for (const value of ['0', '1.001', '100000000', '-1'])
      expect(roomAreaSchema.safeParse(value).success).toBe(false);
    expect(roomCreateSchema.safeParse({ ...item, floorId: id }).success).toBe(
      false,
    );
    expect(roomUpdateSchema.safeParse({ ...item, capacity: '0' }).success).toBe(
      false,
    );
  });
  test('validates scoped identities and requires enriched fields for reads', () => {
    expect(
      parseRoom(roomMutationSchema, item, { id, propertyId })
        .currentRentalAmount,
    ).toBe(item.currentRentalAmount);
    expect(() =>
      parseRoom(roomMutationSchema, item, { propertyId: id }),
    ).toThrow();
    expect(roomReadSchema.safeParse(item).success).toBe(false);
    expect(
      roomReadSchema.safeParse({
        ...item,
        propertyCode: 'P',
        propertyName: 'Property',
        buildingCode: null,
        buildingName: null,
        floorCode: null,
        floorName: null,
        currentOccupantCount: 0,
      }).success,
    ).toBe(true);
  });
});

const buildingId = '30000000-0000-4000-8000-000000000001';
const floorId = '40000000-0000-4000-8000-000000000001';
const nil = '00000000-0000-0000-0000-000000000000';

const enriched = {
  ...item,
  propertyCode: 'P',
  propertyName: 'Property',
  buildingCode: null,
  buildingName: null,
  floorCode: null,
  floorName: null,
  currentOccupantCount: 0,
};

test.each([
  { buildingId: null, floorId: null },
  { buildingId, floorId },
])('accepts paired locations across write/read boundaries: %j', (location) => {
  for (const schema of [roomCreateSchema, roomUpdateSchema, roomMutationSchema])
    expect(schema.safeParse({ ...item, ...location }).success).toBe(true);
  expect(roomReadSchema.safeParse({ ...enriched, ...location }).success).toBe(
    true,
  );
});

test.each([
  { buildingId, floorId: null },
  { buildingId: null, floorId },
])('rejects either unpaired location and focuses Floor: %j', (location) => {
  for (const schema of [roomCreateSchema, roomUpdateSchema]) {
    const result = schema.safeParse({ ...item, ...location });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({ path: ['floorId'] }),
      );
  }

  expect(roomMutationSchema.safeParse({ ...item, ...location }).success).toBe(
    false,
  );
  expect(roomReadSchema.safeParse({ ...enriched, ...location }).success).toBe(
    false,
  );
});

test.each(['', nil, 'not-a-uuid'])(
  'rejects invalid IDs without clearing them: %s',
  (invalid) => {
    for (const field of ['buildingId', 'floorId'] as const) {
      for (const schema of [roomCreateSchema, roomUpdateSchema]) {
        const result = schema.safeParse({
          ...item,
          buildingId,
          floorId,
          [field]: invalid,
        });
        expect(result.success).toBe(false);
        if (!result.success)
          expect(result.error.issues).toContainEqual(
            expect.objectContaining({ path: [field] }),
          );
      }

      expect(roomListInputSchema.safeParse({ [field]: invalid }).success).toBe(
        false,
      );
    }

    for (const field of ['id', 'propertyId', 'buildingId', 'floorId']) {
      expect(
        roomMutationSchema.safeParse({ ...item, [field]: invalid }).success,
      ).toBe(false);
      expect(
        roomReadSchema.safeParse({ ...enriched, [field]: invalid }).success,
      ).toBe(false);
    }
  },
);

test('omitted write locations clear both IDs, while response fields remain required', () => {
  const withoutLocation = Object.fromEntries(
    Object.entries(item).filter(
      ([key]) => !['buildingId', 'floorId'].includes(key),
    ),
  );

  for (const schema of [roomCreateSchema, roomUpdateSchema]) {
    expect(schema.parse(withoutLocation)).toMatchObject({
      buildingId: null,
      floorId: null,
    });
    expect(schema.safeParse({ ...withoutLocation, buildingId }).success).toBe(
      false,
    );
    expect(schema.safeParse({ ...withoutLocation, floorId }).success).toBe(
      false,
    );
  }

  expect(roomMutationSchema.safeParse(withoutLocation).success).toBe(false);
  expect(
    roomReadSchema.safeParse({ ...enriched, floorId: undefined }).success,
  ).toBe(false);
});

test('read filters stay independent and false canonicalizes to omission', () => {
  expect(roomListInputSchema.parse({ buildingId })).toStrictEqual({
    buildingId,
  });
  expect(roomListInputSchema.parse({ floorId })).toStrictEqual({ floorId });
  expect(roomListInputSchema.parse({ buildingId, floorId })).toStrictEqual({
    buildingId,
    floorId,
  });
  expect(roomListInputSchema.parse({ independentOnly: true })).toStrictEqual({
    independentOnly: true,
  });
  for (const independentOnly of [false, undefined])
    expect(
      roomListInputSchema.parse({ buildingId, independentOnly }),
    ).toStrictEqual({ buildingId });
});

test.each([{ buildingId }, { floorId }, { buildingId, floorId }])(
  'independent-only rejects location filters on its own field: %j',
  (location) => {
    const result = roomListInputSchema.safeParse({
      ...location,
      independentOnly: true,
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({ path: ['independentOnly'] }),
      );
  },
);

test.each(['true', 'false', '', 0, null])(
  'API input requires a boolean, not %j',
  (independentOnly) => {
    expect(roomListInputSchema.safeParse({ independentOnly }).success).toBe(
      false,
    );
  },
);

test('the occupant count is a number every time, never null', () => {
  expect(
    roomReadSchema.safeParse({ ...enriched, currentOccupantCount: null })
      .success,
  ).toBe(false);
  expect(
    roomReadSchema.safeParse({ ...enriched, currentOccupantCount: '2' }).data
      ?.currentOccupantCount,
  ).toBe(2);
});
