import { appHref } from '@/config/paths';
import { dateOnlySchema, uuidSchema } from '@/lib/api-contracts';
import type { FilterValues } from '@/lib/use-url-filters';

import { maxReportProperties } from '../api/report-contracts';

/** The filters every report page shares. They live in the URL, so a drilldown can carry them. */
export const reportFilterNames = [
  'properties',
  'period',
  'from',
  'to',
  'compare',
] as const;
export type ReportFilterValues = FilterValues<
  (typeof reportFilterNames)[number]
>;

export const periodValues = [
  'this-month',
  'last-month',
  '3-months',
  'custom',
] as const;
export type ReportPeriod = (typeof periodValues)[number];
export const defaultPeriod: ReportPeriod = 'this-month';

export type ReportFilters = {
  /** Empty means every Property the caller can reach. */
  propertyIds: string[];
  period: ReportPeriod;
  from: string;
  to: string;
  compare: boolean;
};

const isPeriod = (value: string): value is ReportPeriod =>
  (periodValues as readonly string[]).includes(value);
const isDay = (value: string) => dateOnlySchema.safeParse(value).success;

/** Reads the URL values; anything malformed falls back, and an id list is deduplicated and sorted. */
export const parseReportFilters = (
  values: ReportFilterValues,
): ReportFilters => {
  const period = isPeriod(values.period) ? values.period : defaultPeriod;
  const custom = period === 'custom';

  return {
    propertyIds: [
      ...new Set(
        values.properties
          .split(',')
          .filter((id) => uuidSchema.safeParse(id).success),
      ),
    ]
      .sort()
      .slice(0, maxReportProperties),
    period,
    from: custom && isDay(values.from) ? values.from : '',
    to: custom && isDay(values.to) ? values.to : '',
    compare: values.compare === 'true',
  };
};

export const toReportFilterValues = (
  filters: ReportFilters,
): ReportFilterValues => ({
  properties: filters.propertyIds.join(','),
  period: filters.period,
  from: filters.from,
  to: filters.to,
  compare: filters.compare ? 'true' : '',
});

/** The query-string fields that carry the filter context to another report page. */
export const reportFilterSearch = (filters: ReportFilters) => {
  const values = toReportFilterValues(filters);

  return Object.fromEntries(
    reportFilterNames.map((name) => [name, values[name] || undefined]),
  );
};

export const operationalReportIds = [
  'rooms',
  'contracts',
  'occupants',
] as const;
export type OperationalReportId = (typeof operationalReportIds)[number];

export const isOperationalReport = (
  value: string,
): value is OperationalReportId =>
  (operationalReportIds as readonly string[]).includes(value);

export const financialReportIds = ['revenue', 'debt', 'deposits'] as const;
export type FinancialReportId = (typeof financialReportIds)[number];
export type ReportId = OperationalReportId | FinancialReportId;

export const isFinancialReport = (value: string): value is FinancialReportId =>
  (financialReportIds as readonly string[]).includes(value);

export const dashboardHref = (filters: ReportFilters) =>
  appHref('dashboard', undefined, reportFilterSearch(filters));

/** A report page with the dashboard's filters, plus the filters of that report. */
export const reportHref = (
  report: ReportId,
  filters: ReportFilters,
  drill: Record<string, string | undefined> = {},
) =>
  appHref('report', { report }, { ...reportFilterSearch(filters), ...drill });
