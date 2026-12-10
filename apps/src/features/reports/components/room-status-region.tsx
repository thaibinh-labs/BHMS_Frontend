import { LazyStackedStatusBar } from '@/components/charts';
import { formatNumber } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { OperationalSummaryQuery } from '../hooks/use-operational-summary';

/** One bar of the rooms that are for rent, split by status. */
export const RoomStatusRegion = ({
  query,
  animate,
}: {
  query: OperationalSummaryQuery;
  animate: boolean;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const figures = query.data?.totals;

  return (
    <LazyStackedStatusBar
      title={t('reports:roomStatus')}
      status={
        query.isError && !query.data
          ? 'error'
          : !figures
            ? 'loading'
            : figures.rentableRooms === 0
              ? 'empty'
              : 'ready'
      }
      onRetry={() => void query.refetch()}
      animate={animate ? 'auto' : false}
      tableHeaders={{
        status: t('reports:status'),
        count: t('reports:roomsCount'),
      }}
      formatCount={(value) => formatNumber(value, language)}
      note={
        figures && figures.inactiveRooms > 0
          ? t('reports:inactiveRoomsNote', {
              v0: formatNumber(figures.inactiveRooms, language),
            })
          : undefined
      }
      segments={
        figures
          ? [
              {
                key: 'occupied',
                label: t('reports:occupied'),
                count: figures.occupiedRooms,
                color: 1,
              },
              {
                key: 'pending',
                label: t('reports:pendingMoveIn'),
                count: figures.pendingMoveInRooms,
                color: 4,
              },
              {
                key: 'vacant',
                label: t('reports:vacant'),
                count: figures.availableRooms,
                color: 2,
              },
            ]
          : []
      }
    />
  );
};
