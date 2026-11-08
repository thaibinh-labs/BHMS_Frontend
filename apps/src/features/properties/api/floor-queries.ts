import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';
import { sendCreate } from '@/lib/idempotency';

import {
  floorSchema,
  floorPageSchema,
  floorCreateSchema,
  floorUpdateSchema,
  hierarchyLifecycleSchema,
  parseHierarchy,
  type HierarchyListInput,
  type Floor,
  type HierarchyLifecycle,
} from './hierarchy-contracts';

export const getFloors = async (
  propertyId: string,
  buildingId: string,
  input: HierarchyListInput,
  signal?: AbortSignal,
) => {
  const result = parseHierarchy(
    floorPageSchema,
    await api.get<unknown>(
      apiRoutes.floors.collection(propertyId, buildingId),
      { params: input, signal },
    ),
  );
  for (const item of result.items)
    parseHierarchy(floorSchema, item, { propertyId, buildingId });

  return result;
};

export const floorsApi = {
  detail: async (
    propertyId: string,
    buildingId: string,
    id: string,
    signal?: AbortSignal,
  ) =>
    parseHierarchy(
      floorSchema,
      await api.get<unknown>(
        apiRoutes.floors.detail(propertyId, buildingId, id),
        { signal },
      ),
      { id, propertyId, buildingId },
    ),
  create: async (
    propertyId: string,
    buildingId: string,
    input: {
      code: string;
      name: string;
      displayOrder: number | null;
    },
  ) =>
    parseHierarchy(
      floorSchema,
      await sendCreate(
        apiRoutes.floors.collection(propertyId, buildingId),
        floorCreateSchema.parse(input),
      ),
      { propertyId, buildingId },
    ),
  update: async (
    propertyId: string,
    buildingId: string,
    id: string,
    input: {
      name: string;
      displayOrder: number | null;
      version: number;
    },
  ) =>
    parseHierarchy(
      floorSchema,
      await api.put<unknown>(
        apiRoutes.floors.detail(propertyId, buildingId, id),
        floorUpdateSchema.parse(input),
      ),
      { id, propertyId, buildingId },
    ),
  lifecycle: async (
    propertyId: string,
    buildingId: string,
    item: Floor,
    input: HierarchyLifecycle,
  ) =>
    parseHierarchy(
      floorSchema,
      await api.post<unknown>(
        apiRoutes.floors[
          item.status === 'active' ? 'deactivate' : 'reactivate'
        ](propertyId, buildingId, item.id),
        hierarchyLifecycleSchema.parse(input),
      ),
      { id: item.id, propertyId, buildingId },
    ),
};
