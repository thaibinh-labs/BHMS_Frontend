import { api } from '@/lib/api-client';
import { parseContract } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

import { propertyAccessSchema } from './access-contracts';

export const accessApi = {
  propertyAuthority: async (propertyId: string, signal?: AbortSignal) =>
    parseContract(
      propertyAccessSchema.refine((value) => value.propertyId === propertyId),
      await api.get<unknown>(apiRoutes.properties.access(propertyId), {
        signal,
      }),
    ),
};
