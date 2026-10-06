import { api } from '@/lib/api-client';
import {
  accessPageSchema,
  userAccessSchema,
  propertyAccessSchema,
  rolesSchema,
  roleSchema,
  capabilitiesSchema,
  parseContract,
  type ListInput,
  type UserAccessWrite,
  type MemberAccessWrite,
  type RoleWrite,
  type RoleCreate,
} from '@/lib/api-contracts';

const usersPath = (propertyId: string | null) =>
  propertyId ? `/api/v1/properties/${propertyId}/users` : '/api/v1/users';
const rolesPath = (propertyId: string | null) =>
  propertyId ? `/api/v1/properties/${propertyId}/roles` : '/api/v1/roles';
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
  user: async (id: string, signal?: AbortSignal) =>
    parseContract(
      userAccessSchema,
      await api.get<unknown>(`${usersPath(null)}/${id}/access`, { signal }),
    ),
  writeUser: async (id: string, input: UserAccessWrite) =>
    parseContract(
      userAccessSchema,
      await api.put<unknown>(`${usersPath(null)}/${id}/access`, input),
    ),
  member: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseContract(
      propertyAccessSchema,
      await api.get<unknown>(`${usersPath(propertyId)}/${id}/access`, {
        signal,
      }),
    ),
  writeMember: async (
    propertyId: string,
    id: string,
    input: MemberAccessWrite,
  ) =>
    parseContract(
      propertyAccessSchema,
      await api.put<unknown>(`${usersPath(propertyId)}/${id}/access`, input),
    ),
  roles: async (propertyId: string | null, signal?: AbortSignal) =>
    parseContract(
      rolesSchema,
      await api.get<unknown>(rolesPath(propertyId), { signal }),
    ),
  writeRole: async (propertyId: string | null, id: string, input: RoleWrite) =>
    parseContract(
      roleSchema,
      await api.put<unknown>(`${rolesPath(propertyId)}/${id}`, input),
    ),
  createRole: async (propertyId: string, input: RoleCreate) =>
    parseContract(
      roleSchema,
      await api.post<unknown>(rolesPath(propertyId), input),
    ),
  capabilities: async (signal?: AbortSignal) =>
    parseContract(
      capabilitiesSchema,
      await api.get<unknown>('/api/v1/access/capabilities', { signal }),
    ),
};
