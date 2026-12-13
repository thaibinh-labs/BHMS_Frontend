import { api } from '@/lib/api-client';
import { parseContract } from '@/lib/api-contracts';
import { apiRoutes } from '@/lib/api-routes';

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
  type DebtBreakdownRequest,
  type DebtSearchRequest,
  type DepositSearchRequest,
  type FinancialSummaryRequest,
  type RevenueSearchRequest,
  type RevenueSeriesRequest,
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
  type OperationalContractsRequest,
  type OperationalOccupantsRequest,
  type OperationalRoomsRequest,
  type OperationalSummaryRequest,
} from './report-contracts';

/** Reports are read-only POSTs, parsed losslessly so no amount is ever rounded. */
const read = async <S extends Parameters<typeof parseContract>[0]>(
  route: string,
  body: unknown,
  schema: S,
  signal?: AbortSignal,
) =>
  parseContract(
    schema,
    await api.post<unknown>(route, body, { signal, lossless: true }),
  );

export const reportsApi = {
  operationalSummary: (
    input: OperationalSummaryRequest,
    signal?: AbortSignal,
  ) =>
    read(
      apiRoutes.reports.operationalSummary,
      operationalSummaryRequestSchema.parse(input),
      operationalSummarySchema,
      signal,
    ),
  operationalRooms: (input: OperationalRoomsRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.operationalRooms,
      operationalRoomsRequestSchema.parse(input),
      operationalRoomsPageSchema,
      signal,
    ),
  operationalContracts: (
    input: OperationalContractsRequest,
    signal?: AbortSignal,
  ) =>
    read(
      apiRoutes.reports.operationalContracts,
      operationalContractsRequestSchema.parse(input),
      operationalContractsPageSchema,
      signal,
    ),
  operationalOccupants: (
    input: OperationalOccupantsRequest,
    signal?: AbortSignal,
  ) =>
    read(
      apiRoutes.reports.operationalOccupants,
      operationalOccupantsRequestSchema.parse(input),
      operationalOccupantsPageSchema,
      signal,
    ),
  financialSummary: (input: FinancialSummaryRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialSummary,
      financialSummaryRequestSchema.parse(input),
      financialSummarySchema,
      signal,
    ),
  revenueSeries: (input: RevenueSeriesRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialRevenueSeries,
      revenueSeriesRequestSchema.parse(input),
      revenueSeriesSchema,
      signal,
    ),
  debtBreakdown: (input: DebtBreakdownRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialDebtBreakdown,
      debtBreakdownRequestSchema.parse(input),
      debtBreakdownSchema,
      signal,
    ),
  revenueRows: (input: RevenueSearchRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialRevenue,
      revenueSearchRequestSchema.parse(input),
      revenuePageSchema,
      signal,
    ),
  debtRows: (input: DebtSearchRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialDebt,
      debtSearchRequestSchema.parse(input),
      debtPageSchema,
      signal,
    ),
  depositRows: (input: DepositSearchRequest, signal?: AbortSignal) =>
    read(
      apiRoutes.reports.financialDeposits,
      depositSearchRequestSchema.parse(input),
      depositPageSchema,
      signal,
    ),
};
