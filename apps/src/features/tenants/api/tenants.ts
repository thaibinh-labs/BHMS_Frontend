import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  parseTenant,
  tenantCreateSchema,
  tenantCreatedSchema,
  tenantPageSchema,
  tenantSchema,
  tenantSearchSchema,
  tenantUpdateSchema,
  tenantUpdatedSchema,
  type TenantCreate,
  type TenantSearchInput,
  type TenantUpdateInput,
} from './tenant-contracts';

export const tenantsApi = {
  /** POST keeps personal criteria out of URLs and access logs. */
  search: async (
    propertyId: string,
    input: TenantSearchInput,
    signal?: AbortSignal,
  ) =>
    parseTenant(
      tenantPageSchema,
      await api.post<unknown>(
        apiRoutes.tenants.search(uuidSchema.parse(propertyId)),
        tenantSearchSchema.parse(input),
        { signal },
      ),
    ),
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseTenant(
      tenantSchema,
      await api.get<unknown>(
        apiRoutes.tenants.detail(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        { signal },
      ),
      { id, propertyId },
    ),
  /** Retrying the same body after an unknown outcome resends the same Idempotency-Key. */
  create: async (propertyId: string, input: TenantCreate) =>
    parseTenant(
      tenantCreatedSchema,
      await sendCreate(
        apiRoutes.tenants.collection(uuidSchema.parse(propertyId)),
        tenantCreateSchema.parse(input),
      ),
      { propertyId },
    ),
  /** A full replace guarded by `version`. A stale version is a 409, not a retry. */
  update: async (propertyId: string, id: string, input: TenantUpdateInput) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.put<unknown>(
        apiRoutes.tenants.detail(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        tenantUpdateSchema.parse(input),
      ),
      { id, propertyId },
    ),
};
