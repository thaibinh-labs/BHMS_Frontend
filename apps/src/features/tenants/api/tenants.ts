import { api } from '@/lib/api-client';
import { uuidSchema } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { readAsArrayBuffer } from '@/lib/files/file-io';
import { sendCreate } from '@/lib/idempotency';

import {
  attachmentFileProblem,
  attachmentSideSchema,
  parseTenant,
  tenantContractRolesSchema,
  tenantCreateSchema,
  tenantOccupanciesSchema,
  tenantStatusChangeSchema,
  tenantCreatedSchema,
  tenantPageSchema,
  tenantSchema,
  tenantEndLinkSchema,
  tenantLinkSchema,
  tenantScopeSearchSchema,
  tenantSearchSchema,
  tenantUpdateSchema,
  tenantUpdatedSchema,
  type AttachmentSide,
  type TenantCreate,
  type TenantScopeSearchInput,
  type TenantStatusChange,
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
  /** The Contracts of this Property the Tenant is a member of, newest first. */
  contractRoles: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseTenant(
      tenantContractRolesSchema,
      await api.get<unknown>(
        apiRoutes.tenants.contractRoles(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        { signal },
      ),
    ),
  /** The stays of the Tenant at this Property, newest first. */
  occupancies: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseTenant(
      tenantOccupanciesSchema,
      await api.get<unknown>(
        apiRoutes.tenants.occupancies(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        { signal },
      ),
    ),
  /** A repeat on a Tenant already in that state is a success that changes nothing. */
  deactivate: async (
    propertyId: string,
    id: string,
    input: TenantStatusChange,
  ) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.tenants.deactivate(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        tenantStatusChangeSchema.parse(input),
      ),
      { id, propertyId },
    ),
  reactivate: async (
    propertyId: string,
    id: string,
    input: TenantStatusChange,
  ) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.tenants.reactivate(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        tenantStatusChangeSchema.parse(input),
      ),
      { id, propertyId },
    ),
  /** Owner only: searches every Tenant of the scope to link an existing one. */
  searchScope: async (input: TenantScopeSearchInput, signal?: AbortSignal) =>
    parseTenant(
      tenantPageSchema,
      await api.post<unknown>(
        apiRoutes.tenants.scopeSearch,
        tenantScopeSearchSchema.parse(input),
        { signal },
      ),
    ),
  /** Owner only: starts a link at the Property, guarded by the Tenant version. */
  link: async (propertyId: string, id: string, version: number) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.tenants.link(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        tenantLinkSchema.parse({ version }),
      ),
      { id, propertyId },
    ),
  /** Ends the Property's link. The reason is optional. */
  endLink: async (
    propertyId: string,
    id: string,
    input: { version: number; reason?: string | null },
  ) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.post<unknown>(
        apiRoutes.tenants.endLink(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
        ),
        tenantEndLinkSchema.parse(input),
      ),
      { id, propertyId },
    ),
  /** The file is the raw body and the version a query parameter. The server judges the bytes. */
  uploadAttachment: async (
    propertyId: string,
    id: string,
    side: AttachmentSide,
    file: File,
    version: number,
  ) => {
    if (attachmentFileProblem(file))
      throw new Error('Invalid attachment file.');

    return parseTenant(
      tenantUpdatedSchema,
      await api.put<unknown>(
        apiRoutes.tenants.attachment(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
          attachmentSideSchema.parse(side),
        ),
        await readAsArrayBuffer(file),
        {
          params: { version },
          headers: { 'Content-Type': 'application/octet-stream' },
        },
      ),
      { id, propertyId },
    );
  },
  removeAttachment: async (
    propertyId: string,
    id: string,
    side: AttachmentSide,
    version: number,
  ) =>
    parseTenant(
      tenantUpdatedSchema,
      await api.delete<unknown>(
        apiRoutes.tenants.attachment(
          uuidSchema.parse(propertyId),
          uuidSchema.parse(id),
          attachmentSideSchema.parse(side),
        ),
        { params: { version } },
      ),
      { id, propertyId },
    ),
  /** The file's data. A plain link would carry no bearer token. */
  downloadAttachment: (
    propertyId: string,
    id: string,
    side: AttachmentSide,
    signal?: AbortSignal,
  ) =>
    api.download(
      apiRoutes.tenants.attachment(
        uuidSchema.parse(propertyId),
        uuidSchema.parse(id),
        attachmentSideSchema.parse(side),
      ),
      { signal },
    ),
};
