import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

import { ErrorState, EmptyState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { OperationalSummaryQuery } from '../hooks/use-operational-summary';
import { reportHref, type ReportFilters } from '../lib/report-filters';

/** The things that need action now; every row opens the list behind it. */
export const TodoRegion = ({
  query,
  filters,
}: {
  query: OperationalSummaryQuery;
  filters: ReportFilters;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const ending = query.data?.totals.contractsEndingSoon ?? 0;

  return (
    <Card className="min-w-0 space-y-3 p-card">
      <h2 className="text-section-title font-semibold">{t('reports:toDo')}</h2>
      {query.isError && !query.data ? (
        <ErrorState onRetry={() => void query.refetch()} />
      ) : !query.data ? (
        <Skeleton className="h-12 w-full" />
      ) : ending === 0 ? (
        <EmptyState title={t('reports:nothingToDo')} />
      ) : (
        <ul className="divide-y">
          <li>
            <Link
              to={reportHref('contracts', filters, { endingSoon: 'true' })}
              className="flex min-h-touch items-center justify-between gap-2 py-2 text-body hover:text-primary"
            >
              {t('reports:contractsEndingSoon', {
                v0: formatNumber(ending, language),
              })}
              <ChevronRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </li>
        </ul>
      )}
    </Card>
  );
};
