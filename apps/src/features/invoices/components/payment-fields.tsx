import { useFormContext } from 'react-hook-form';

import { DatePicker } from '@/components/ui/date-time-picker';
import { ChoiceSelect, DialogControl, DialogField } from '@/components/ui/form';
import { Input, MoneyInput } from '@/components/ui/input';
import { businessTimeZone } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';

import {
  paymentMethodValues,
  type PaymentMethod,
} from '../api/payment-contracts';
import { paymentMethodLabel } from '../lib/invoice-labels';

/**
 * Money moved in or out: amount, day, method and the transfer reference, which a transfer
 * needs. `prefix` places them under a nested field, such as a replacement payment.
 */
export const PaymentFields = ({
  prefix = '',
  date = { name: 'paymentDate', label: 'invoices:paymentDate' },
}: {
  prefix?: string;
  date?: {
    name: string;
    label: 'invoices:paymentDate' | 'invoices:refundDate';
  };
}) => {
  const t = useTranslate();
  const method = useFormContext().watch(`${prefix}method`) as PaymentMethod;

  return (
    <div className="grid gap-form sm:grid-cols-2">
      <DialogField name={`${prefix}amount`} label={t('invoices:amount')}>
        {(field) => (
          <MoneyInput
            maxLength={20}
            className="min-h-11"
            value={field.value as string}
            onValueChange={field.onChange}
          />
        )}
      </DialogField>
      <DialogControl name={`${prefix}${date.name}`}>
        {(field, error) => (
          <DatePicker
            label={t(date.label)}
            name={field.name}
            value={field.value as string}
            timeZone={businessTimeZone}
            error={error}
            onValueChange={field.onChange}
          />
        )}
      </DialogControl>
      <DialogControl name={`${prefix}method`}>
        {(field, error) => (
          <ChoiceSelect
            label={t('invoices:method')}
            value={field.value as PaymentMethod}
            error={error}
            onChange={field.onChange}
            options={paymentMethodValues.map((value) => ({
              value,
              label: paymentMethodLabel(value, t),
            }))}
          />
        )}
      </DialogControl>
      <DialogField
        name={`${prefix}reference`}
        label={
          method === 'bank_transfer'
            ? t('invoices:reference')
            : t('invoices:referenceOptional')
        }
      >
        {(field) => (
          <Input
            className="min-h-11"
            maxLength={100}
            autoComplete="off"
            {...field}
          />
        )}
      </DialogField>
    </div>
  );
};
