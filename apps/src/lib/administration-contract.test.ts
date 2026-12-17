// @vitest-environment node
import { propertyAccessSchema } from '@/features/access/api/access-contracts';
import {
  buildingCreateSchema,
  buildingPageSchema,
  buildingSchema,
  buildingUpdateSchema,
  floorCreateSchema,
  floorPageSchema,
  floorSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  propertyCreateSchema,
  propertyStatusSchema,
  propertyUpdateSchema,
} from '@/features/properties/api/hierarchy-contracts';
import {
  propertyPageSchema,
  propertySchema,
} from '@/features/properties/api/property-contracts';
import {
  changeOwnPasswordSchema,
  createUserAccountSchema,
  resetUserPasswordSchema,
  roleSchema,
  updateUserProfileSchema,
  userAccessSchema,
  userAccountSchema,
  userPageSchema,
  userStatusSchema,
} from '@/features/users/api/users';
import {
  describeOpenApiContract,
  withStatus,
} from '@/testing/openapi-contract';

import { apiRoutes as routes } from './api-routes';

const user = '{userId}',
  property = '{propertyId}';

describeOpenApiContract('administration', {
  operations: [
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
  ],
  requests: [
    ['CreateUserAccountRequest', createUserAccountSchema],
    ['UpdateUserAccountRequest', updateUserProfileSchema],
    ['SetUserAccountStatusRequest', withStatus(userStatusSchema)],
    ['ResetUserPasswordRequest', resetUserPasswordSchema],
    ['ChangeOwnPasswordRequest', changeOwnPasswordSchema],
    ['ReplaceUserAccessRequest', userAccessSchema],
    ['CreatePropertyRequest', propertyCreateSchema],
    ['UpdatePropertyRequest', propertyUpdateSchema],
    ['PropertyStatusRequest', withStatus(hierarchyLifecycleSchema)],
    ['CreateBuildingRequest', buildingCreateSchema],
    ['UpdateBuildingRequest', buildingUpdateSchema],
    ['BuildingStatusRequest', withStatus(hierarchyLifecycleSchema)],
    ['CreateFloorRequest', floorCreateSchema],
    ['UpdateFloorRequest', floorUpdateSchema],
    ['FloorStatusRequest', withStatus(hierarchyLifecycleSchema)],
  ],
  responses: [
    ['UserAccountResponse', userAccountSchema],
    ['RoleResponse', roleSchema],
    ['PropertyAccessResponse', propertyAccessSchema],
    ['PageResponseOfAccessUserSummaryResponse', userPageSchema],
    ['PropertyResponse', propertySchema],
    ['PageResponseOfPropertySummaryResponse', propertyPageSchema],
    ['PropertyStatusResponse', propertyStatusSchema],
    ['BuildingResponse', buildingSchema],
    ['PageResponseOfBuildingResponse', buildingPageSchema],
    ['FloorResponse', floorSchema],
    ['PageResponseOfFloorResponse', floorPageSchema],
  ],
});
