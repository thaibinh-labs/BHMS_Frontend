import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  buildingPageSchema,
  buildingSchema,
  buildingCreateSchema,
  buildingUpdateSchema,
  hierarchyLifecycleSchema,
  type Building,
  type HierarchyLifecycle,
  parseHierarchy,
  type HierarchyListInput,
} from './hierarchy-contracts';

/** Parent identity is validated before any Building response reaches the cache. */
export const getBuildings = async (
  propertyId: string,
  input: HierarchyListInput,
  signal?: AbortSignal,
) => {
  const result = parseHierarchy(
    buildingPageSchema,
    await api.get<unknown>(apiRoutes.buildings.collection(propertyId), {
      params: input,
      signal,
    }),
  );
  for (const item of result.items)
    parseHierarchy(buildingPageSchema.shape.items.element, item, {
      propertyId,
    });

  return result;
};

export const buildingsApi = {
  detail: async (propertyId: string, id: string, signal?: AbortSignal) =>
    parseHierarchy(
      buildingSchema,
      await api.get<unknown>(apiRoutes.buildings.detail(propertyId, id), {
        signal,
      }),
      { id, propertyId },
    ),
  create: async (
    propertyId: string,
    input: {
      code: string;
      name: string;
    },
  ) =>
    parseHierarchy(
      buildingSchema,
      await sendCreate(
        apiRoutes.buildings.collection(propertyId),
        buildingCreateSchema.parse(input),
      ),
      { propertyId },
    ),
  update: async (
    propertyId: string,
    id: string,
    input: {
      name: string;
      version: number;
    },
  ) =>
    parseHierarchy(
      buildingSchema,
      await api.put<unknown>(
        apiRoutes.buildings.detail(propertyId, id),
        buildingUpdateSchema.parse(input),
      ),
      { id, propertyId },
    ),
  lifecycle: async (
    propertyId: string,
    item: Building,
    input: HierarchyLifecycle,
  ) =>
    parseHierarchy(
      buildingSchema,
      await api.post<unknown>(
        apiRoutes.buildings[
          item.status === 'active' ? 'deactivate' : 'reactivate'
        ](propertyId, item.id),
        hierarchyLifecycleSchema.parse(input),
      ),
      { id: item.id, propertyId },
    ),
};
