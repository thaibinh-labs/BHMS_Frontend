import { formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { PolicyVersion, ServiceCategory } from '../api/service-contracts';
import { methodLabel, priceUnit } from '../lib/billing-labels';

/** A version's price as the user reads it: "3.500 ₫ / kWh", or the method when it has none. */
export const ServicePrice = ({
  version,
  category,
}: {
  version: PolicyVersion;
  category: ServiceCategory;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const amount = version.unitPrice ?? version.fixedAmount;

  if (amount === null) return <>{methodLabel(version.method, t)}</>;

  return (
    <span className="tabular-nums">
      {formatMoney(amount, language)}
      <span className="text-muted-foreground">
        {' '}
        {priceUnit(version.method, category, t)}
      </span>
    </span>
  );
};
