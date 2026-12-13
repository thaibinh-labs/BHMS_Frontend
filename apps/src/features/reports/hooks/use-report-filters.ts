import { useMemo } from 'react';

import { useOptionalPropertyContext } from '@/lib/property-context';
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
 * already in the URL stay. A Property picked in the header switcher decides the selection; only
 * "all Properties" leaves the choice to the page's own selector, which keeps its URL value.
 */
export const useReportFilters = () => {
  const url = useUrlFilters(reportFilterNames, { period: defaultPeriod });
  const selection = useOptionalPropertyContext()?.selection;
  const fixedPropertyId =
    selection?.kind === 'property' ? selection.propertyId : null;
  const own = useMemo(
    () => parseReportFilters(url.applied),
    // `criteria` joins the applied values, so it changes exactly when they do.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [url.criteria],
  );
  const filters = useMemo(
    () => (fixedPropertyId ? { ...own, propertyIds: [fixedPropertyId] } : own),
    [own, fixedPropertyId],
  );

  return {
    filters,
    /** The header switcher fixed the Property, so the page's own selector has nothing to pick. */
    propertyFixed: fixedPropertyId !== null,
    /** The sorted selection, for a query key. */
    scope: filters.propertyIds.join(','),
    set: (patch: Partial<ReportFilters>) =>
      url.apply(toReportFilterValues({ ...own, ...patch })),
  };
};
