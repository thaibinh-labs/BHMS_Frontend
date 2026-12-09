import { SummaryCard } from '@/components/data-display';
import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { DebtTotals } from '../api/debt-contracts';

/** How many invoices owe money, how much, and how much of it is overdue. */
export const DebtTotalsCards = ({ totals }: { totals: DebtTotals }) => {
  const t = useTranslate();
  const language = useLanguage();

  return (
    <div className="grid gap-form sm:grid-cols-3">
      <SummaryCard
        title={t('invoices:invoicesOwing')}
        value={totals.invoiceCount}
      />
      <SummaryCard
        title={t('invoices:outstanding')}
        value={formatMoney(totals.outstanding, language)}
      />
      <SummaryCard
        title={t('invoices:overdueAmount')}
        tone={BigInt(totals.overdue) > 0n ? 'warning' : undefined}
        value={formatMoney(totals.overdue, language)}
      />
    </div>
  );
};
