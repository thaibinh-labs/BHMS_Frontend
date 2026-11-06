import type { z } from 'zod';

import { localCapabilityMetadata } from '@/features/access/lib/access-policy';
import {
  buildingCreateSchema,
  buildingUpdateSchema,
  floorCreateSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  propertyCreateSchema,
  propertyUpdateSchema,
} from '@/features/properties/api/hierarchy-contracts';
import {
  changeOwnPasswordSchema,
  createUserAccountSchema,
  resetUserPasswordSchema,
  updateUserProfileSchema,
  userAccountSchema,
  userStatusSchema,
} from '@/features/users/api/users';

import catalog from '../../../docs/integration/contracts/capability-catalog-2026-10-09.json';
import contract from '../../../docs/integration/contracts/openapi-2026-10-09.json';

import { apiRoutes as routes } from './api-routes';

const user = '{userId}',
  property = '{propertyId}',
  role = '{roleId}';

// A01-A13, U01-U07 and S01-S06: the public builders are checked against the frozen wire contract.
const operations = [
  ['get', routes.users.collection, '200'],
  ['get', routes.users.access(user), '200'],
  ['put', routes.users.access(user), '200'],
  ['get', routes.roles.collection, '200'],
  ['put', routes.roles.detail(role), '200'],
  ['get', routes.capabilities, '200'],
  ['get', routes.properties.access(property), '200'],
  ['get', routes.properties.users(property), '200'],
  ['get', routes.properties.memberAccess(property, user), '200'],
  ['put', routes.properties.memberAccess(property, user), '200'],
  ['get', routes.properties.roles(property), '200'],
  ['post', routes.properties.roles(property), '200'],
  ['put', routes.properties.role(property, role), '200'],
  ['post', routes.users.collection, '201'],
  ['get', routes.users.detail(user), '200'],
  ['put', routes.users.detail(user), '200'],
  ['post', routes.users.deactivate(user), '200'],
  ['post', routes.users.reactivate(user), '200'],
  ['post', routes.users.resetPassword(user), '200'],
  ['post', routes.session.changePassword, '204'],
  ['post', routes.session.login, '200'],
  ['post', routes.session.refresh, '200'],
  ['post', routes.session.logout, '200'],
  ['get', routes.session.currentUser, '200'],
  ['get', routes.properties.collection, '200'],
  ['get', routes.properties.detail(property), '200'],
  ['post', routes.properties.collection, '201'],
  ['put', routes.properties.detail(property), '200'],
  ['post', routes.properties.deactivate(property), '200'],
  ['post', routes.properties.reactivate(property), '200'],
  ['get', routes.buildings.collection(property), '200'],
  ['get', routes.buildings.detail(property, '{buildingId}'), '200'],
  ['post', routes.buildings.collection(property), '201'],
  ['put', routes.buildings.detail(property, '{buildingId}'), '200'],
  ['post', routes.buildings.deactivate(property, '{buildingId}'), '200'],
  ['post', routes.buildings.reactivate(property, '{buildingId}'), '200'],
  ['get', routes.floors.collection(property, '{buildingId}'), '200'],
  ['get', routes.floors.detail(property, '{buildingId}', '{floorId}'), '200'],
  ['post', routes.floors.collection(property, '{buildingId}'), '201'],
  ['put', routes.floors.detail(property, '{buildingId}', '{floorId}'), '200'],
  [
    'post',
    routes.floors.deactivate(property, '{buildingId}', '{floorId}'),
    '200',
  ],
  [
    'post',
    routes.floors.reactivate(property, '{buildingId}', '{floorId}'),
    '200',
  ],
] as const;

test('every frozen operation has exactly one route contract entry', () => {
  const frozen = Object.entries(contract.paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((method) =>
        ['get', 'post', 'put', 'delete', 'patch'].includes(method),
      )
      .map((method) => `${method} ${path}`),
  );
  expect(
    operations.map(([method, path]) => `${method} ${path}`).sort(),
  ).toEqual(frozen.sort());
});

test.each(operations)(
  'frozen contract supports %s %s with status %s',
  (method, path, status) => {
    const paths = contract.paths as Record<
      string,
      Record<string, { responses: Record<string, unknown> }>
    >;
    expect(paths[path]?.[method]?.responses).toHaveProperty(status);
  },
);

test('Property metadata matches all 21 code-owned capabilities, including global-only exclusions', () => {
  expect(localCapabilityMetadata).toEqual(catalog.capabilities);
  expect(catalog.capabilities).toHaveLength(21);
  expect(
    catalog.capabilities
      .filter((item) => !item.propertyEligible)
      .map((item) => item.key),
  ).toEqual(['property.create', 'invoice.correct', 'payment.correct']);
});

test.each([
  ['UserAccountDocument', userAccountSchema],
  ['CreateUserAccountCommand', createUserAccountSchema],
  ['UpdateUserProfileRequest', updateUserProfileSchema],
  ['UserStatusRequest', userStatusSchema],
  ['ResetUserPasswordRequest', resetUserPasswordSchema],
  ['ChangeOwnPasswordCommand', changeOwnPasswordSchema],
  ['CreatePropertyRequest', propertyCreateSchema],
  ['UpdatePropertyRequest', propertyUpdateSchema],
  ['PropertyLifecycleRequest', hierarchyLifecycleSchema],
  ['CreateBuildingRequest', buildingCreateSchema],
  ['UpdateBuildingRequest', buildingUpdateSchema],
  ['BuildingLifecycleRequest', hierarchyLifecycleSchema],
  ['CreateFloorRequest', floorCreateSchema],
  ['UpdateFloorRequest', floorUpdateSchema],
  ['FloorLifecycleRequest', hierarchyLifecycleSchema],
] as const)(
  'account schema %s exposes exactly the frozen required fields',
  (name, schema: z.AnyZodObject) => {
    const schemas = contract.components.schemas as Record<
      string,
      { required?: string[] }
    >;
    expect(Object.keys(schema.shape).sort()).toEqual(
      [...(schemas[name].required ?? [])].sort(),
    );
  },
);
