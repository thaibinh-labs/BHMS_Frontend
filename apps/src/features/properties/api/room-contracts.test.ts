import { describe, expect, test } from 'vitest';

import {
  parseRoom,
  roomAreaSchema,
  roomCreateSchema,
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
        currentOccupantCount: null,
      }).success,
    ).toBe(true);
  });
});
