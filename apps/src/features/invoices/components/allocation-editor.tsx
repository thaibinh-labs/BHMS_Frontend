import * as React from 'react';
import { get, useFormContext, useFormState } from 'react-hook-form';

import { DialogControl } from '@/components/ui/form';
import { MoneyInput } from '@/components/ui/input';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type { DebtRow } from '../api/payment-contracts';

type Allocation = { invoiceId: string; amount: string };

const digits = (amount: string) => (/^\d+$/.test(amount) ? BigInt(amount) : 0n);
const sum = (rows: readonly { amount: string }[]) =>
  rows.reduce((total, row) => total + digits(row.amount), 0n);

/**
 * One amount per invoice that still owes money, inside a dialog form whose `name` field
 * (`allocations` by default) it fills. A blank amount leaves the invoice out. `available` is the most the
 * amounts can add up to, shown with what is left as the amounts are typed.
 */
export const AllocationEditor = ({
  rows,
  available,
  initial = {},
  name = 'allocations',
}: {
  rows: readonly DebtRow[];
  /** Digits, as typed or as the API gives them. */
  available: string;
  /** Amounts to start with, by invoice id. */
  initial?: Record<string, string>;
  name?: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { setValue, watch, control } = useFormContext();
  const allocations = (watch(name) as Allocation[] | undefined) ?? [];
  // With its rows registered, an error of the whole list sits under `root`.
  const { errors } = useFormState({ control, name });
  const error = (get(errors, `${name}.root.message`) ??
    get(errors, `${name}.message`)) as string | undefined;

  // A new list of invoices replaces the rows; the amounts typed for the old ones go.
  React.useEffect(() => {
    setValue(
      name,
      rows.map((row) => ({
        invoiceId: row.invoiceId,
        amount: initial[row.invoiceId] ?? '',
      })),
    );
    // `initial` only seeds the first rows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, setValue, name]);

  const allocated = sum(allocations);
  const left = digits(available) - allocated;

  if (!rows.length)
    return (
      <p className="text-body text-muted-foreground">
        {t('invoices:nothingOwed')}
      </p>
    );

  return (
    <fieldset className="space-y-2">
      <legend className="text-body font-medium">
        {t('invoices:allocateToInvoices')}
      </legend>
      <ul className="max-h-80 divide-y overflow-y-auto">
        {rows.map((row, index) => (
          <li
            key={row.invoiceId}
            className="grid items-center gap-2 py-2 sm:grid-cols-[1fr_12rem]"
          >
            <div className="min-w-0 text-body">
              <p className="font-medium">
                {row.code} · {monthLabel(row.month)}
              </p>
              <p className="text-metadata text-muted-foreground">
                {t('invoices:owedDue', {
                  outstanding: formatMoney(row.outstanding, language),
                  due: formatDay(row.dueDate),
                })}
                {row.overdue && (
                  <span className="font-medium text-destructive-text">
                    {' · '}
                    {t('invoices:overdue')}
                  </span>
                )}
              </p>
            </div>
            <DialogControl name={`${name}.${index}.amount`}>
              {(field, fieldError) => (
                <div className="space-y-1">
                  <MoneyInput
                    maxLength={20}
                    className="min-h-11"
                    aria-label={t('invoices:allocationFor', {
                      code: row.code,
                    })}
                    aria-invalid={Boolean(fieldError) || undefined}
                    value={(field.value as string | undefined) ?? ''}
                    onValueChange={field.onChange}
                  />
                  {fieldError && (
                    <p role="alert" className="text-metadata text-destructive">
                      {fieldError}
                    </p>
                  )}
                </div>
              )}
            </DialogControl>
          </li>
        ))}
      </ul>
      <p className="text-body tabular-nums" aria-live="polite">
        {t('invoices:allocatedAndLeft', {
          allocated: formatMoney(String(allocated), language),
          left: formatMoney(String(left > 0n ? left : 0n), language),
        })}
      </p>
      {error && (
        <p role="alert" className="text-metadata text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
};
