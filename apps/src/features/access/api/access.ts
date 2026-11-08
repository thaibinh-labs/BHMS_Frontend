import { api } from '@/lib/api-client';
import { parseContract, type ListInput } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  accessPageSchema,
  capabilitiesSchema,
  memberAccessSchema,
  propertyAccessSchema,
  rolesSchema,
  roleSchema,
  userAccessSchema,
  type MemberAccessWrite,
  type RoleCreate,
  type RoleWrite,
  type UserAccessWrite,
} from './access-contracts';

const usersPath = (propertyId: string | null) =>
  propertyId
    ? apiRoutes.properties.users(propertyId)
    : apiRoutes.users.collection;

const rolesPath = (propertyId: string | null) =>
  propertyId
    ? apiRoutes.properties.roles(propertyId)
    : apiRoutes.roles.collection;

export const accessApi = {
  users: async (
    propertyId: string | null,
    input: ListInput,
    signal?: AbortSignal,
  ) =>
    parseContract(
      accessPageSchema,
      await api.get<unknown>(usersPath(propertyId), { params: input, signal }),
    ),
  propertyAuthority: async (propertyId: string, signal?: AbortSignal) =>
    parseContract(
      propertyAccessSchema.refine((value) => value.propertyId === propertyId),
      await api.get<unknown>(apiRoutes.properties.access(propertyId), {
        signal,
      }),
    ),
  user: async (id: string, signal?: AbortSignal) =>
    parseContract(
      userAccessSchema,
      await api.get<unknown>(apiRoutes.users.access(id), { signal }),
    ),
  writeUser: async (id: string, input: UserAccessWrite) =>
    parseContract(
      userAccessSchema,
      await api.put<unknown>(apiRoutes.users.access(id), input),
    ),
  member: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseContract(
      memberAccessSchema,
      await api.get<unknown>(
        apiRoutes.properties.memberAccess(propertyId, id),
        {
          signal,
        },
      ),
    ),
  writeMember: async (
    propertyId: string,
    id: string,
    input: MemberAccessWrite,
  ) =>
    parseContract(
      memberAccessSchema,
      await api.put<unknown>(
        apiRoutes.properties.memberAccess(propertyId, id),
        input,
      ),
    ),
  roles: async (propertyId: string | null, signal?: AbortSignal) =>
    parseContract(
      rolesSchema,
      await api.get<unknown>(rolesPath(propertyId), { signal }),
    ),
  writeRole: async (propertyId: string | null, id: string, input: RoleWrite) =>
    parseContract(
      roleSchema,
      await api.put<unknown>(
        propertyId
          ? apiRoutes.properties.role(propertyId, id)
          : apiRoutes.roles.detail(id),
        input,
      ),
    ),
  createRole: async (propertyId: string, input: RoleCreate) =>
    parseContract(roleSchema, await sendCreate(rolesPath(propertyId), input)),
  capabilities: async (signal?: AbortSignal) =>
    parseContract(
      capabilitiesSchema,
      await api.get<unknown>(apiRoutes.capabilities, { signal }),
    ),
};
