import { LazyRankedBars } from '@/components/charts';
import { formatMoney, formatVndCompact } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { DebtBreakdownQuery } from '../hooks/use-financial';

/** Three overdue groups, darker with age. A not-yet-due bar is deliberately absent. */
export const DebtRegion = ({
  query,
  animate,
}: {
  query: DebtBreakdownQuery;
  animate: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const overdue = query.data?.overdue;

  return (
    <LazyRankedBars
      title={t('reports:overdueDebt')}
      status={
        query.isError && !overdue ? 'error' : !overdue ? 'loading' : 'ready'
      }
      onRetry={() => void query.refetch()}
      animate={animate ? 'auto' : false}
      tableHeaders={{
        label: t('reports:overdueDebtColumn'),
        value: t('reports:overdueDebtValue'),
      }}
      formatCompact={(amount) => formatVndCompact(amount, language)}
      formatExact={(amount) => formatMoney(amount, language)}
      data={
        overdue
          ? [
              {
                key: '1-7',
                label: t('reports:overdue1To7'),
                value: overdue.days1To7,
                color: 4,
              },
              {
                key: '8-30',
                label: t('reports:overdue8To30'),
                value: overdue.days8To30,
                color: 3,
              },
              {
                key: '30+',
                label: t('reports:overdueOver30'),
                value: overdue.over30Days,
                color: 5,
              },
            ]
          : []
      }
    />
  );
};
