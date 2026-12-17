// @vitest-environment node
import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  auditActorSchema,
  auditDetailSchema,
  auditFilterOptionsSchema,
  auditPageSchema,
  auditSummarySchema,
} from './audit-contracts';

describeOpenApiContract('audit', {
  operations: [
    ['get', routes.audit.collection, '200'],
    ['get', routes.audit.detail('{eventId}'), '200'],
    ['get', routes.audit.actors, '200'],
    ['get', routes.audit.filterOptions, '200'],
  ],
  responses: [
    [
      'AuditPageResponseOfAuditSummaryResponse',
      auditPageSchema(auditSummarySchema),
    ],
    ['AuditDetailResponse', auditDetailSchema],
    [
      'AuditPageResponseOfAuditActorResponse',
      auditPageSchema(auditActorSchema),
    ],
    ['AuditFilterOptionsResponse', auditFilterOptionsSchema],
  ],
});
