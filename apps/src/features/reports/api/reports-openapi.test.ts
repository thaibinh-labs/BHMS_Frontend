// @vitest-environment node
import { apiRoutes as routes } from '@/lib/api-routes';
import { describeOpenApiContract } from '@/testing/openapi-contract';

import {
  debtBreakdownRequestSchema,
  debtBreakdownSchema,
  debtPageSchema,
  debtSearchRequestSchema,
  depositPageSchema,
  depositSearchRequestSchema,
  financialSummaryRequestSchema,
  financialSummarySchema,
  revenuePageSchema,
  revenueSearchRequestSchema,
  revenueSeriesRequestSchema,
  revenueSeriesSchema,
} from './financial-contracts';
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
    ['post', routes.reports.financialSummary, '200'],
    ['post', routes.reports.financialRevenueSeries, '200'],
    ['post', routes.reports.financialDebtBreakdown, '200'],
    ['post', routes.reports.financialRevenue, '200'],
    ['post', routes.reports.financialDebt, '200'],
    ['post', routes.reports.financialDeposits, '200'],
  ],
  requests: [
    ['OperationalSummaryRequest', operationalSummaryRequestSchema],
    ['SearchOperationalRoomsRequest', operationalRoomsRequestSchema],
    ['SearchOperationalContractsRequest', operationalContractsRequestSchema],
    ['SearchOperationalOccupantsRequest', operationalOccupantsRequestSchema],
    ['FinancialSummaryRequest', financialSummaryRequestSchema],
    ['RevenueSeriesRequest', revenueSeriesRequestSchema],
    ['DebtBreakdownRequest', debtBreakdownRequestSchema],
    ['SearchRevenueRequest', revenueSearchRequestSchema],
    ['SearchFinancialDebtRequest', debtSearchRequestSchema],
    ['SearchHeldDepositsRequest', depositSearchRequestSchema],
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
    ['FinancialSummaryResponse', financialSummarySchema],
    ['RevenueSeriesResponse', revenueSeriesSchema],
    ['DebtBreakdownResponse', debtBreakdownSchema],
    ['FinancialPageResponseOfRevenueRowResponse', revenuePageSchema],
    ['FinancialPageResponseOfFinancialDebtRowResponse', debtPageSchema],
    ['FinancialPageResponseOfDepositRowResponse', depositPageSchema],
  ],
});
