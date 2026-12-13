import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { businessToday } from '@/lib/business-date';
import { useSession } from '@/lib/session/session-provider';

import {
  debtBucketValues,
  paymentMethodValues,
  revenueKindValues,
  type DebtBucket,
  type RevenueKind,
} from '../api/financial-contracts';
import { reportsApi } from '../api/reports';
import { reportKeys } from '../api/reports-keys';
import { periodRange } from '../lib/period';
import type { FinancialReportId, ReportFilters } from '../lib/report-filters';

import { reportPageSize } from './use-operational-report';

/** The filters a financial list adds to the shared period and Property selection. */
export type FinancialCriteria = {
  kind: string;
  method: string;
  bucket: string;
  overdueOnly: boolean;
  roomId: string;
};

const pick = <T extends string>(values: readonly T[], value: string) =>
  (values as readonly string[]).includes(value) ? (value as T) : undefined;

export const kindOf = (value: string): RevenueKind | undefined =>
  pick(revenueKindValues, value);
export const bucketOf = (value: string): DebtBucket | undefined =>
  pick(debtBucketValues, value);
export const methodOf = (value: string) => pick(paymentMethodValues, value);

export type FinancialReportPage = Awaited<
  ReturnType<(typeof reportsApi)['revenueRows' | 'debtRows' | 'depositRows']>
>;

export const useFinancialReport = (
  report: FinancialReportId,
  filters: ReportFilters,
  criteria: FinancialCriteria,
  page: number,
  generatedAt?: string,
) => {
  const { actor } = useSession();
  const range = periodRange(filters, businessToday());
  const kind = kindOf(criteria.kind);
  // An unallocated list is a current snapshot and takes no period.
  const needsPeriod = report === 'revenue' && kind !== 'unallocated';
  const base = {
    ...(filters.propertyIds.length
      ? { propertyIds: [...filters.propertyIds] }
      : {}),
    page,
    pageSize: reportPageSize,
    ...(generatedAt ? { generatedAt } : {}),
  };

  return useQuery<FinancialReportPage>({
    queryKey: reportKeys.financialPage(actor, report, {
      scope: filters.propertyIds.join(','),
      criteria: JSON.stringify([
        needsPeriod ? range : null,
        criteria,
        generatedAt,
      ]),
      page,
    }),
    queryFn: async ({ signal }) => {
      switch (report) {
        case 'revenue':
          return reportsApi.revenueRows(
            {
              ...base,
              ...(needsPeriod ? range! : {}),
              ...(kind ? { kind } : {}),
              ...(methodOf(criteria.method)
                ? { method: methodOf(criteria.method) }
                : {}),
            },
            signal,
          );
        case 'debt':
          return reportsApi.debtRows(
            {
              ...base,
              ...(criteria.overdueOnly ? { overdueOnly: true } : {}),
              ...(bucketOf(criteria.bucket)
                ? { bucket: bucketOf(criteria.bucket) }
                : {}),
              ...(criteria.roomId ? { roomId: criteria.roomId } : {}),
            },
            signal,
          );
        case 'deposits':
          return reportsApi.depositRows(
            {
              ...base,
              ...(criteria.roomId ? { roomId: criteria.roomId } : {}),
            },
            signal,
          );
      }
    },
    enabled: Boolean(actor && (!needsPeriod || range)),
    placeholderData: keepPreviousData,
    meta: { feedback: 'silent' },
  });
};
