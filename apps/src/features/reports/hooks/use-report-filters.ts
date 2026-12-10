import { useMemo } from 'react';

import { useUrlFilters } from '@/lib/use-url-filters';

import {
  defaultPeriod,
  parseReportFilters,
  reportFilterNames,
  toReportFilterValues,
  type ReportFilters,
} from '../lib/report-filters';

/**
 * The Property selection, period and compare toggle of the dashboard and its drilldowns, read
 * from and written to the URL. A change applies at once; page and any report-specific filters
 * already in the URL stay.
 */
export const useReportFilters = () => {
  const url = useUrlFilters(reportFilterNames, { period: defaultPeriod });
  const filters = useMemo(
    () => parseReportFilters(url.applied),
    // `criteria` joins the applied values, so it changes exactly when they do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [url.criteria],
  );

  return {
    filters,
    /** The sorted selection, for a query key. */
    scope: filters.propertyIds.join(','),
    set: (patch: Partial<ReportFilters>) =>
      url.apply(toReportFilterValues({ ...filters, ...patch })),
  };
};
