import { api } from '@/lib/api-client';
import {
  propertyAccessSchema,
  propertyPageSchema,
  propertySchema,
  parseContract,
  type ListInput,
} from '@/lib/api-contracts';

export const getProperties = async (
  input: ListInput & { status?: 'active' | 'inactive' } = {},
  signal?: AbortSignal,
) =>
  parseContract(
    propertyPageSchema,
    await api.get<unknown>('/api/v1/properties', { params: input, signal }),
  );
export const getProperty = async (propertyId: string, signal?: AbortSignal) =>
  parseContract(
    propertySchema,
    await api.get<unknown>(`/api/v1/properties/${propertyId}`, { signal }),
  );
export const getPropertyAccess = async (
  propertyId: string,
  signal?: AbortSignal,
) =>
  parseContract(
    propertyAccessSchema,
    await api.get<unknown>(`/api/v1/properties/${propertyId}/access`, {
      signal,
    }),
  );
