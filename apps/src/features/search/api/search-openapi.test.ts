// @vitest-environment node
import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import { searchRequestSchema, searchResponseSchema } from './search-contracts';

describeOpenApiContract('search', {
  operations: [['post', routes.search, '200']],
  requests: [['SearchRequest', searchRequestSchema]],
  responses: [['SearchResponse', searchResponseSchema]],
});
