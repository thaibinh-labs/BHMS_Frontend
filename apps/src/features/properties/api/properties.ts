import { api } from '@/lib/api-client';
import {
  propertyAccessSchema,
  propertyPageSchema,
  propertySchema,
  parseContract,
  type ListInput,
} from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

export const getProperties = async (
  input: ListInput & { status?: 'active' | 'inactive' } = {},
  signal?: AbortSignal,
) =>
  parseContract(
    propertyPageSchema,
    await api.get<unknown>(apiRoutes.properties.collection, {
      params: input,
      signal,
    }),
  );
export const getProperty = async (propertyId: string, signal?: AbortSignal) =>
  parseContract(
    propertySchema,
    await api.get<unknown>(apiRoutes.properties.detail(propertyId), { signal }),
  );
export const getPropertyAccess = async (
  propertyId: string,
  signal?: AbortSignal,
) =>
  parseContract(
    propertyAccessSchema,
    await api.get<unknown>(apiRoutes.properties.access(propertyId), {
      signal,
    }),
  );
