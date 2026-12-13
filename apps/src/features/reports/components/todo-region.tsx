import { ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';

import { ErrorState, EmptyState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMoney, formatNumber } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type {
  DebtBreakdownQuery,
  FinancialSummaryQuery,
} from '../hooks/use-financial';
import type { OperationalSummaryQuery } from '../hooks/use-operational-summary';
import { reportHref, type ReportFilters } from '../lib/report-filters';

type Query = { isError: boolean; data?: unknown; refetch: () => unknown };

/**
 * The things that need action now; every row opens the list behind it. A region the caller
 * cannot read passes `undefined` and adds no rows.
 */
export const TodoRegion = ({
  operational,
  summary,
  debt,
  filters,
}: {
  operational?: OperationalSummaryQuery;
  summary?: FinancialSummaryQuery;
  debt?: DebtBreakdownQuery;
  filters: ReportFilters;
}) => {
  const t = useTranslate();
  const headingId = useId();
  const language = useLanguage();
  const queries: Query[] = [];
  for (const query of [operational, summary, debt])
    if (query) queries.push(query);
  const ending = operational?.data?.totals.contractsEndingSoon ?? 0;
  const over30 = debt?.data?.overdue.over30Days ?? '0';
  const top = debt?.data?.topRooms[0];
  const unallocated = summary?.data?.totals.unallocated;
  const rows: { key: string; to: string; text: string }[] = [];

  if (ending > 0)
    rows.push({
      key: 'ending',
      to: reportHref('contracts', filters, { endingSoon: 'true' }),
      text: t('reports:contractsEndingSoon', {
        v0: formatNumber(ending, language),
      }),
    });
  if (BigInt(over30) > 0n)
    rows.push({
      key: 'over30',
      to: reportHref('debt', filters, { bucket: 'over_30' }),
      text: t('reports:overdueTodo', { v0: formatMoney(over30, language) }),
    });
  if (top && BigInt(top.outstanding) > 0n)
    rows.push({
      key: 'top-room',
      to: reportHref('debt', filters, { roomId: top.roomId }),
      text: t('reports:topRoomTodo', {
        v0: top.roomCode,
        v1: formatMoney(top.outstanding, language),
      }),
    });
  if (unallocated && unallocated.paymentCount > 0)
    rows.push({
      key: 'unallocated',
      to: reportHref('revenue', filters, { kind: 'unallocated' }),
      text: t('reports:unallocatedTodo', {
        v0: formatNumber(unallocated.paymentCount, language),
        v1: formatMoney(unallocated.amount, language),
      }),
    });

  const failed = queries.some((query) => query.isError && !query.data);
  const loading = queries.some((query) => !query.isError && !query.data);

  return (
    <Card
      role="region"
      aria-labelledby={headingId}
      className="min-w-0 space-y-3 p-card"
    >
      <h3 id={headingId} className="text-body font-semibold">
        {t('reports:toDo')}
      </h3>
      {rows.length > 0 ? (
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                to={row.to}
                className="flex min-h-touch items-center justify-between gap-2 py-2 text-body hover:text-primary"
              >
                {row.text}
                <ChevronRight className="size-4 shrink-0" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : failed ? (
        <ErrorState
          onRetry={() => queries.forEach((query) => void query.refetch())}
        />
      ) : loading ? (
        <Skeleton className="h-12 w-full" />
      ) : (
        <EmptyState title={t('reports:nothingToDo')} />
      )}
    </Card>
  );
};
