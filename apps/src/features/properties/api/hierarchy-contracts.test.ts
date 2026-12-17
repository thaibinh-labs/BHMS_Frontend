// @vitest-environment node
import {
  floorSchema,
  floorCreateSchema,
  parseHierarchy,
  propertyCreateSchema,
  propertyUpdateSchema,
} from './hierarchy-contracts';
import { propertySchema } from './property-contracts';

const id = '11111111-1111-4111-8111-111111111111';

test('normalize optional values without narrowing printable business codes', () => {
  expect(
    propertyCreateSchema.parse({
      code: ' Khu A-01 ',
      name: ' Nhà A ',
      address: ' ',
      description: null,
    }),
  ).toEqual({
    code: 'Khu A-01',
    name: 'Nhà A',
    address: null,
    description: null,
  });
  expect(propertyUpdateSchema.shape).not.toHaveProperty('code');
  expect(
    propertyCreateSchema.safeParse({
      code: 'A\n',
      name: 'A',
      address: null,
      description: null,
    }).success,
  ).toBe(false);
  expect(
    propertyCreateSchema.safeParse({
      code: 'A\nB',
      name: 'A',
      address: null,
      description: null,
    }).success,
  ).toBe(false);
});

test.each([-1, 0.5, 2147483648])(
  'reject invalid floor display order %s',
  (displayOrder) => {
    expect(
      floorCreateSchema.safeParse({ code: 'F', name: 'Tầng', displayOrder })
        .success,
    ).toBe(false);
  },
);

test('parse wire integers and reject wrong hierarchy identity without exposing the response', () => {
  const floor = {
    id,
    propertyId: id,
    buildingId: id,
    code: 'F',
    name: 'Tầng',
    displayOrder: '0',
    status: 'active',
    version: '4294967295',
  };
  expect(
    parseHierarchy(floorSchema, floor, { propertyId: id }).displayOrder,
  ).toBe(0);
  expect(() =>
    parseHierarchy(floorSchema, floor, {
      buildingId: '22222222-2222-4222-8222-222222222222',
    }),
  ).toThrow();
  expect(() =>
    parseHierarchy(propertySchema, {
      ...floor,
      address: null,
      description: null,
      version: '4294967296',
    }),
  ).toThrow();
});
