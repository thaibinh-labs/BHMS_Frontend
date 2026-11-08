import { api } from '@/lib/api-client';
import { parseContract, type HierarchyListInput } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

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
import { propertyPageSchema, propertySchema } from './property-contracts';

export const getProperties = async (
  input: HierarchyListInput = {},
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
      await sendCreate(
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
