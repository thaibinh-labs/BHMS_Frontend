import { api } from '@/lib/api-client';
import { parseContract } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

import {
  searchRequestSchema,
  searchResponseSchema,
  type SearchRequest,
} from './search-contracts';

export const searchApi = {
  search: async (input: SearchRequest, signal?: AbortSignal) =>
    parseContract(
      searchResponseSchema,
      await api.post<unknown>(
        apiRoutes.search,
        searchRequestSchema.parse(input),
        { signal, lossless: true },
      ),
    ),
};
