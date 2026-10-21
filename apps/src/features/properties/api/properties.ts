import { api } from '@/lib/api-client';
import {
  propertyAccessSchema,
  propertyPageSchema,
  propertySchema,
  parseContract,
  type ListInput,
} from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

import {
  parseHierarchy,
  propertyCreateSchema,
  propertyUpdateSchema,
  hierarchyLifecycleSchema,
  propertyStatusSchema,
  type PropertyCreate,
  type PropertyUpdate,
  type HierarchyLifecycle,
} from './hierarchy-contracts';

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
  parseHierarchy(
    propertySchema,
    await api.get<unknown>(apiRoutes.properties.detail(propertyId), { signal }),
    { id: propertyId },
  );

export const propertiesApi = {
  create: async (input: PropertyCreate) =>
    parseHierarchy(
      propertySchema,
      await api.post<unknown>(
        apiRoutes.properties.collection,
        propertyCreateSchema.parse(input),
      ),
    ),
  update: async (id: string, input: PropertyUpdate) =>
    parseHierarchy(
      propertySchema,
      await api.put<unknown>(
        apiRoutes.properties.detail(id),
        propertyUpdateSchema.parse(input),
      ),
      { id },
    ),
  lifecycle: async (
    id: string,
    action: 'deactivate' | 'reactivate',
    input: HierarchyLifecycle,
  ) =>
    parseHierarchy(
      propertyStatusSchema,
      await api.post<unknown>(
        apiRoutes.properties[action](id),
        hierarchyLifecycleSchema.parse(input),
      ),
      { id },
    ),
};
export const getPropertyAccess = async (
  propertyId: string,
  signal?: AbortSignal,
) =>
  parseHierarchy(
    propertyAccessSchema,
    await api.get<unknown>(apiRoutes.properties.access(propertyId), {
      signal,
    }),
    { propertyId },
  );
