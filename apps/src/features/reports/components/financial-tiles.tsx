import { AnimatedNumber, SummaryCard } from '@/components/data-display';
import {
  formatMoney,
  formatVndCompact,
  toChartNumber,
} from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { FinancialSummaryQuery } from '../hooks/use-financial';

const dash = '—';

/** A money figure that counts up; the exact amount stays in the text for screen readers. */
const Money = ({ amount, animate }: { amount: string; animate: boolean }) => {
  const language = useLanguage();
  const target = toChartNumber(amount) ?? 0;

  return (
    <AnimatedNumber
      value={target}
      animate={animate}
      format={(value) =>
        // While counting the value is a fraction; the final value is shown exactly.
        value === target
          ? formatMoney(amount, language)
          : formatVndCompact(String(Math.round(value)), language)
      }
    />
  );
};

type TileProps = {
  query: FinancialSummaryQuery;
  animate: boolean;
};

export const CollectedTile = ({ query, animate }: TileProps) => {
  const t = useTranslate();
  const totals = query.data?.totals;
  const change = query.data?.comparison?.net;
  const delta = change ? BigInt(change.delta) : 0n;

  return (
    <SummaryCard
      title={t('reports:collected')}
      value={
        totals ? <Money amount={totals.revenue.net} animate={animate} /> : dash
      }
    >
      <p className="text-metadata text-muted-foreground">
        {!change
          ? t('reports:collectedHint')
          : change.percent === null
            ? t('reports:deltaNoBase')
            : delta === 0n
              ? t('reports:deltaFlat')
              : t(delta > 0n ? 'reports:deltaUp' : 'reports:deltaDown', {
                  v0: change.percent.replace('-', ''),
                })}
      </p>
    </SummaryCard>
  );
};

export const OutstandingTile = ({ query, animate }: TileProps) => {
  const t = useTranslate();
  const language = useLanguage();
  const debt = query.data?.totals.debt;

  return (
    <SummaryCard
      title={t('reports:outstanding')}
      tone={debt && BigInt(debt.overdue) > 0n ? 'warning' : undefined}
      value={
        debt ? <Money amount={debt.outstanding} animate={animate} /> : dash
      }
    >
      <p className="text-metadata text-muted-foreground">
        {debt
          ? BigInt(debt.overdue) > 0n
            ? t('reports:outstandingContext', {
                v0: formatMoney(debt.overdue, language),
              })
            : t('reports:outstandingNone')
          : ''}
      </p>
    </SummaryCard>
  );
};

export const DepositsTile = ({ query, animate }: TileProps) => {
  const t = useTranslate();
  const deposits = query.data?.totals.deposits;

  return (
    <SummaryCard
      title={t('reports:depositsHeld')}
      value={
        deposits ? (
          <Money amount={deposits.heldTotal} animate={animate} />
        ) : (
          dash
        )
      }
    >
      <p className="text-metadata text-muted-foreground">
        {deposits
          ? t('reports:depositsContext', { v0: deposits.heldCount })
          : ''}
      </p>
    </SummaryCard>
  );
};
