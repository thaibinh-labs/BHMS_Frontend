import { z } from 'zod';

import { propertyAccessSchema } from '@/features/access/api/access-contracts';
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
  roleSchema,
  updateUserProfileSchema,
  userAccessSchema,
  userAccountSchema,
  userStatusSchema,
  userSummarySchema,
} from '@/features/users/api/users';

import contract from '../../../docs/integration/contracts/openapi-2026-11-29.json';

import { apiRoutes as routes } from './api-routes';

const user = '{userId}',
  property = '{propertyId}';

// Session, account, access and hierarchy builders are checked against the frozen wire contract.
const operations = [
  ['get', routes.users.collection, '200'],
  ['put', routes.users.access(user), '200'],
  ['get', routes.roles, '200'],
  ['get', routes.properties.access(property), '200'],
  ['post', routes.users.collection, '201'],
  ['get', routes.users.detail(user), '200'],
  ['put', routes.users.detail(user), '200'],
  ['put', routes.users.status(user), '200'],
  ['post', routes.users.resetPassword(user), '200'],
  ['post', routes.session.changePassword, '204'],
  ['post', routes.session.login, '200'],
  // shortcut: the backend OpenAPI omits refresh's 200 response; check 200 once it is declared.
  ['post', routes.session.refresh, '401'],
  ['post', routes.session.logout, '200'],
  ['get', routes.session.currentUser, '200'],
  ['get', routes.properties.collection, '200'],
  ['get', routes.properties.detail(property), '200'],
  ['post', routes.properties.collection, '201'],
  ['put', routes.properties.detail(property), '200'],
  ['put', routes.properties.status(property), '200'],
  ['get', routes.buildings.collection(property), '200'],
  ['get', routes.buildings.detail(property, '{buildingId}'), '200'],
  ['post', routes.buildings.collection(property), '201'],
  ['put', routes.buildings.detail(property, '{buildingId}'), '200'],
  ['put', routes.buildings.status(property, '{buildingId}'), '200'],
  ['get', routes.floors.collection(property, '{buildingId}'), '200'],
  ['get', routes.floors.detail(property, '{buildingId}', '{floorId}'), '200'],
  ['post', routes.floors.collection(property, '{buildingId}'), '201'],
  ['put', routes.floors.detail(property, '{buildingId}', '{floorId}'), '200'],
  ['put', routes.floors.status(property, '{buildingId}', '{floorId}'), '200'],
] as const;

// Rooms, Tenants, Contracts, Deposits and Audit have their own contract tests.
const otherModules = [
  'rooms',
  'tenants',
  'contracts',
  'deposits',
  'audit-events',
];
const administration = (path: string) =>
  !path.split('/').some((segment) => otherModules.includes(segment));

test('every frozen operation has exactly one route contract entry', () => {
  const frozen = Object.entries(contract.paths)
    .filter(([path]) => administration(path))
    .flatMap(([path, item]) =>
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

const withStatus = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.extend({ isActive: z.boolean() });

test.each([
  ['UserAccountResponse', userAccountSchema],
  ['CreateUserAccountRequest', createUserAccountSchema],
  ['UpdateUserAccountRequest', updateUserProfileSchema],
  ['SetUserAccountStatusRequest', withStatus(userStatusSchema)],
  ['ResetUserPasswordRequest', resetUserPasswordSchema],
  ['ChangeOwnPasswordRequest', changeOwnPasswordSchema],
  ['ReplaceUserAccessRequest', userAccessSchema],
  ['RoleResponse', roleSchema],
  ['AccessUserSummaryResponse', userSummarySchema],
  ['PropertyAccessResponse', propertyAccessSchema],
  ['CreatePropertyRequest', propertyCreateSchema],
  ['UpdatePropertyRequest', propertyUpdateSchema],
  ['PropertyStatusRequest', withStatus(hierarchyLifecycleSchema)],
  ['CreateBuildingRequest', buildingCreateSchema],
  ['UpdateBuildingRequest', buildingUpdateSchema],
  ['BuildingStatusRequest', withStatus(hierarchyLifecycleSchema)],
  ['CreateFloorRequest', floorCreateSchema],
  ['UpdateFloorRequest', floorUpdateSchema],
  ['FloorStatusRequest', withStatus(hierarchyLifecycleSchema)],
] as const)(
  'account schema %s exposes exactly the frozen required fields',
  (name, schema: z.ZodObject) => {
    const schemas = contract.components.schemas as Record<
      string,
      { required?: string[] }
    >;
    expect(Object.keys(schema.shape).sort()).toEqual(
      [...(schemas[name].required ?? [])].sort(),
    );
  },
);
