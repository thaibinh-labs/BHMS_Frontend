import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  operationalContractsPageSchema,
  operationalContractsRequestSchema,
  operationalOccupantsPageSchema,
  operationalOccupantsRequestSchema,
  operationalRoomsPageSchema,
  operationalRoomsRequestSchema,
  operationalSummaryRequestSchema,
  operationalSummarySchema,
} from './report-contracts';

describeOpenApiContract('reports', {
  operations: [
    ['post', routes.reports.operationalSummary, '200'],
    ['post', routes.reports.operationalRooms, '200'],
    ['post', routes.reports.operationalContracts, '200'],
    ['post', routes.reports.operationalOccupants, '200'],
  ],
  requests: [
    ['OperationalSummaryRequest', operationalSummaryRequestSchema],
    ['SearchOperationalRoomsRequest', operationalRoomsRequestSchema],
    ['SearchOperationalContractsRequest', operationalContractsRequestSchema],
    ['SearchOperationalOccupantsRequest', operationalOccupantsRequestSchema],
  ],
  responses: [
    ['OperationalSummaryResponse', operationalSummarySchema],
    [
      'ReportPageResponseOfOperationalRoomRowResponse',
      operationalRoomsPageSchema,
    ],
    [
      'ReportPageResponseOfOperationalContractRowResponse',
      operationalContractsPageSchema,
    ],
    [
      'ReportPageResponseOfOperationalOccupantRowResponse',
      operationalOccupantsPageSchema,
    ],
  ],
});
