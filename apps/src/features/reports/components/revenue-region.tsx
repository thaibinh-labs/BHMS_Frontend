import { LazyRevenueBars } from '@/components/charts';
import { formatMoney, formatVndCompact } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { RevenueSeriesQuery } from '../hooks/use-financial';

/** Six months of Đã lập hóa đơn beside Thực thu; no ratio between them is shown. */
export const RevenueRegion = ({
  query,
  animate,
}: {
  query: RevenueSeriesQuery;
  animate: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const months = query.data?.months;

  return (
    <LazyRevenueBars
      title={t('reports:revenueByMonth')}
      status={
        query.isError && !months ? 'error' : !months ? 'loading' : 'ready'
      }
      onRetry={() => void query.refetch()}
      animate={animate ? 'auto' : false}
      animationDelay={240}
      labels={{
        period: t('reports:monthColumn'),
        invoiced: t('reports:invoiced'),
        collected: t('reports:collectedSeries'),
      }}
      formatCompact={(amount) => formatVndCompact(amount, language)}
      formatExact={(amount) => formatMoney(amount, language)}
      data={(months ?? []).map((month) => ({
        key: month.month,
        label: `T${Number(month.month.slice(5))}`,
        invoiced: month.invoiced,
        collected: month.revenue.net,
      }))}
    />
  );
};
