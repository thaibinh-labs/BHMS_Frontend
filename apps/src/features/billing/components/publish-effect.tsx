import { ImpactNote } from '@/components/data-display';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import {
  priceOf,
  type CalculationMethod,
  type PolicySeries,
  type Service,
} from '../api/billing-contracts';
import { methodLabel, monthLabel, priceUnit } from '../lib/billing-labels';

/** "From 12/2026 every Contract on this series pays 3.800 ₫ / kWh." */
export const PublishEffect = ({
  service,
  series,
  month,
  method,
  amount,
}: {
  service: Service;
  series: PolicySeries;
  month: string;
  method: CalculationMethod;
  amount: string | number | null;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const digits = String(amount ?? '').replace(/[\s.,]/g, '');
  // While the amount is still being typed there is nothing sure to promise yet.
  if (
    priceOf(method) &&
    !(/^\d+$/.test(digits) && Number.isSafeInteger(Number(digits)))
  )
    return null;
  const price = priceOf(method)
    ? `${formatRent(digits, language)} ${priceUnit(method, service.category, t)}`
    : methodLabel(method, t);

  return (
    <ImpactNote
      changes={[]}
      notices={[
        t('billing:publishEffect', {
          month: monthLabel(month),
          series: series.name,
          price,
        }),
      ]}
    />
  );
};
