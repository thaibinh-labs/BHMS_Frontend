import { shiftMonth } from '@/lib/business-date';

import type { ReportFilters } from './report-filters';

const lastDayOf = (month: string) => {
  const [year, number] = month.split('-').map(Number);

  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
};

/**
 * The inclusive day range a period filter names, or null while a custom range is incomplete or
 * reversed. Only boundaries are worked out here; every figure comes from the server.
 */
export const periodRange = (
  filters: Pick<ReportFilters, 'period' | 'from' | 'to'>,
  today: string,
): { from: string; to: string } | null => {
  const month = today.slice(0, 7);

  switch (filters.period) {
    case 'this-month':
      return { from: `${month}-01`, to: today };

    case 'last-month': {
      const previous = shiftMonth(month, -1);

      return { from: `${previous}-01`, to: lastDayOf(previous) };
    }

    case '3-months':
      return { from: `${shiftMonth(month, -2)}-01`, to: today };
    case 'custom':
      return filters.from && filters.to && filters.to >= filters.from
        ? { from: filters.from, to: filters.to }
        : null;
  }
};
