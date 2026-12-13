import { AnimatedNumber, SummaryCard } from '@/components/data-display';
import { formatNumber } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { OperationalFigures } from '../api/report-contracts';

type TileProps = {
  /** Absent while loading or when the query failed. */
  figures?: OperationalFigures;
  animate: boolean;
  /** A tile on a failed or loading query shows a dash, not a made-up zero. */
  failed?: boolean;
};

const dash = '—';

export const OccupancyTile = ({ figures, animate, failed }: TileProps) => {
  const t = useTranslate();
  const language = useLanguage();
  // The rate is the server's two-decimal string; it is only turned into a number to display it.
  const rate = figures ? Number(figures.occupancyRate) : undefined;
  const format = (value: number) =>
    `${formatNumber(value, language, { maximumFractionDigits: 1 })}%`;

  return (
    <SummaryCard
      title={t('reports:occupancyRate')}
      value={
        rate === undefined ? (
          dash
        ) : (
          <AnimatedNumber value={rate} format={format} animate={animate} />
        )
      }
    >
      <p className="text-metadata text-muted-foreground">
        {figures
          ? t('reports:occupancyContext', {
              v0: formatNumber(figures.occupiedRooms, language),
              v1: formatNumber(figures.rentableRooms, language),
            })
          : failed
            ? t('reports:noData')
            : ''}
      </p>
    </SummaryCard>
  );
};

export const ContractsTile = ({ figures, animate, failed }: TileProps) => {
  const t = useTranslate();
  const language = useLanguage();
  const ending = figures ? figures.contractsEndingSoon : 0;

  return (
    <SummaryCard
      title={t('reports:activeContracts')}
      tone={ending > 0 ? 'warning' : undefined}
      value={
        figures ? (
          <AnimatedNumber
            value={figures.activeContracts}
            format={(value) => formatNumber(Math.round(value), language)}
            animate={animate}
          />
        ) : (
          dash
        )
      }
    >
      <p className="text-metadata text-muted-foreground">
        {figures
          ? ending > 0
            ? t('reports:contractsEndingContext', {
                v0: formatNumber(ending, language),
              })
            : t('reports:activeContractsHint')
          : failed
            ? t('reports:noData')
            : ''}
      </p>
    </SummaryCard>
  );
};
