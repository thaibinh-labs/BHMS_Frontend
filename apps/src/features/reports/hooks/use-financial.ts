import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { businessToday } from '@/lib/business-date';
import { useSession } from '@/lib/session/session-provider';

import { reportsApi } from '../api/reports';
import { reportKeys } from '../api/reports-keys';
import { periodRange } from '../lib/period';
import type { ReportFilters } from '../lib/report-filters';

const common = {
  placeholderData: keepPreviousData,
  meta: { feedback: 'silent' },
} as const;

const scopeInput = (ids: readonly string[]) =>
  ids.length ? { propertyIds: [...ids] } : {};

/** The money figures of the selected period; off while a custom range is incomplete. */
export const useFinancialSummary = (filters: ReportFilters) => {
  const { actor } = useSession();
  const range = periodRange(filters, businessToday());
  const scope = filters.propertyIds.join(',');

  return useQuery({
    queryKey: reportKeys.financial(actor, 'summary', {
      scope,
      criteria: `${range?.from}|${range?.to}|${filters.compare}`,
    }),
    queryFn: ({ signal }) =>
      reportsApi.financialSummary(
        {
          ...scopeInput(filters.propertyIds),
          ...range!,
          compare: filters.compare,
        },
        signal,
      ),
    enabled: Boolean(actor && range),
    ...common,
  });
};

/** The last six months, independent of the period filter. */
export const useRevenueSeries = (propertyIds: readonly string[]) => {
  const { actor } = useSession();

  return useQuery({
    queryKey: reportKeys.financial(actor, 'revenue-series', {
      scope: propertyIds.join(','),
      criteria: '6',
    }),
    queryFn: ({ signal }) =>
      reportsApi.revenueSeries(
        { ...scopeInput(propertyIds), months: 6 },
        signal,
      ),
    enabled: Boolean(actor),
    ...common,
  });
};

export const useDebtBreakdown = (propertyIds: readonly string[]) => {
  const { actor } = useSession();

  return useQuery({
    queryKey: reportKeys.financial(actor, 'debt-breakdown', {
      scope: propertyIds.join(','),
      criteria: '',
    }),
    queryFn: ({ signal }) =>
      reportsApi.debtBreakdown(scopeInput(propertyIds), signal),
    enabled: Boolean(actor),
    ...common,
  });
};

export type FinancialSummaryQuery = ReturnType<typeof useFinancialSummary>;
export type RevenueSeriesQuery = ReturnType<typeof useRevenueSeries>;
export type DebtBreakdownQuery = ReturnType<typeof useDebtBreakdown>;
