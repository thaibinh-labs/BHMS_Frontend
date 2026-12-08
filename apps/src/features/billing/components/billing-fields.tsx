import { ChoiceSelect, FieldFrame, MonthStepper } from '@/components/ui/form';
import { MoneyInput } from '@/components/ui/input';
import { shiftMonth } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import {
  priceOf,
  type CalculationMethod,
  type ServiceCategory,
} from '../api/service-contracts';
import { methodHelp, methodLabel, priceUnit } from '../lib/billing-labels';

/**
 * A price on one row: how it is computed, the amount the method takes, and the month it starts.
 * Used where a price is first set, so adding a service and adding a price read the same.
 */
export const PriceFields = ({
  category,
  methods,
  method,
  onMethod,
  price,
  onPrice,
  startMonth,
  onStartMonth,
  aroundMonth,
  errors,
}: {
  category: ServiceCategory;
  methods: readonly CalculationMethod[];
  method: CalculationMethod;
  onMethod: (method: CalculationMethod) => void;
  price: string;
  onPrice: (price: string) => void;
  startMonth: string;
  onStartMonth: (month: string) => void;
  aroundMonth: string;
  errors: { method?: string; price?: string; startMonth?: string };
}) => {
  const t = useTranslate();
  const taken = priceOf(method);
  const unit = priceUnit(method, category, t);

  return (
    <div className="grid gap-form sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <ChoiceSelect
        label={t('billing:calculationMethod')}
        value={method}
        onChange={onMethod}
        error={errors.method}
        options={methods.map((value) => ({
          value,
          label: methodLabel(value, t),
          help: methodHelp(value, t),
        }))}
      />
      {taken ? (
        <FieldFrame
          label={
            taken === 'unitPrice'
              ? t('billing:unitPriceIn', { unit })
              : t('billing:amountIn', { unit })
          }
          error={errors.price}
        >
          <MoneyInput
            maxLength={20}
            className="min-h-11"
            value={price}
            aria-invalid={Boolean(errors.price) || undefined}
            onValueChange={onPrice}
          />
        </FieldFrame>
      ) : (
        <span aria-hidden="true" />
      )}
      <MonthStepper
        label={t('billing:fromMonth')}
        value={startMonth}
        min={shiftMonth(aroundMonth, -12)}
        max={shiftMonth(aroundMonth, 12)}
        onChange={onStartMonth}
        error={errors.startMonth}
      />
    </div>
  );
};
