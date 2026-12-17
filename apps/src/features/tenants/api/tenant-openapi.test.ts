// @vitest-environment node
import { apiRoutes as routes } from '@/lib/api-routes';
import {
  describeOpenApiContract,
  withStatus,
} from '@/testing/openapi-contract';

import {
  tenantContractRoleSchema,
  tenantCreateSchema,
  tenantCreatedSchema,
  tenantEndLinkSchema,
  tenantLinkSchema,
  tenantOccupancySchema,
  tenantPageSchema,
  tenantSchema,
  tenantScopeSearchSchema,
  tenantSearchSchema,
  tenantStatusChangeSchema,
  tenantUpdateSchema,
  tenantUpdatedSchema,
} from './tenant-contracts';

const property = '{propertyId}',
  tenant = '{tenantId}',
  side = '{side}';

describeOpenApiContract('tenants', {
  operations: [
    ['post', routes.tenants.collection(property), '201'],
    ['post', routes.tenants.search(property), '200'],
    ['get', routes.tenants.detail(property, tenant), '200'],
    ['put', routes.tenants.detail(property, tenant), '200'],
    ['post', routes.tenants.link(property, tenant), '200'],
    ['post', routes.tenants.endLink(property, tenant), '200'],
    ['put', routes.tenants.status(property, tenant), '200'],
    ['get', routes.tenants.contractRoles(property, tenant), '200'],
    ['get', routes.tenants.occupancies(property, tenant), '200'],
    ['put', routes.tenants.attachment(property, tenant, side), '200'],
    ['delete', routes.tenants.attachment(property, tenant, side), '200'],
    ['get', routes.tenants.attachment(property, tenant, side), '200'],
    ['post', routes.tenants.scopeSearch, '200'],
  ],
  requests: [
    ['CreateTenantRequest', tenantCreateSchema],
    ['UpdateTenantRequest', tenantUpdateSchema],
    ['SearchTenantsRequest', tenantSearchSchema],
    ['SearchTenantsInScopeRequest', tenantScopeSearchSchema],
    ['LinkTenantRequest', tenantLinkSchema],
    ['EndTenantLinkRequest', tenantEndLinkSchema],
    ['TenantStatusRequest', withStatus(tenantStatusChangeSchema)],
  ],
  responses: [
    ['TenantCreatedResponse', tenantCreatedSchema],
    ['TenantResponse', tenantSchema],
    ['TenantUpdatedResponse', tenantUpdatedSchema],
    ['PageResponseOfTenantSummaryResponse', tenantPageSchema],
    ['TenantContractRoleResponse', tenantContractRoleSchema],
    ['TenantOccupancyResponse', tenantOccupancySchema],
  ],
});
