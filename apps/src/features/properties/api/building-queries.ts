import { api } from '@/lib/api-client';
import { apiRoutes } from '@/lib/api-routes';

import {
  buildingPageSchema,
  parseHierarchy,
  type HierarchyListInput,
} from './hierarchy-contracts';

/** Read dependency of Property detail; Building commands belong to the next slice. */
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
