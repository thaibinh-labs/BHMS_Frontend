import * as React from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-display';
import { monthLabel } from '@/lib/business-date';
import { formatInstant, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import { lineKindValues, type Invoice } from '../api/invoice-contracts';
import { lineKindLabel } from '../lib/invoice-labels';

/** A line or a later adjustment, read in one table so its amounts add up to the total. */
type Row = {
  id: string;
  kind: string;
  description: React.ReactNode;
  unit: React.ReactNode;
  amount: string;
};

/** The invoice's lines by kind, then every adjustment made after it was issued. */
export const InvoiceLinesTable = ({ invoice }: { invoice: Invoice }) => {
  const t = useTranslate();
  const language = useLanguage();
  const money = (amount: string) => formatMoney(amount, language);

  const lines: Row[] = [...invoice.lines]
    .sort(
      (a, b) =>
        lineKindValues.indexOf(a.kind) - lineKindValues.indexOf(b.kind) ||
        a.month.localeCompare(b.month),
    )
    .map((line) => ({
      id: line.id,
      kind: lineKindLabel(line.kind, t),
      description: (
        <>
          <p className="break-words">{line.label ?? line.description ?? '—'}</p>
          <p className="text-metadata text-muted-foreground">
            {line.chargeableDays !== null && line.daysInMonth !== null
              ? t('invoices:monthWithDays', {
                  month: monthLabel(line.month),
                  days: line.chargeableDays,
                  total: line.daysInMonth,
                })
              : monthLabel(line.month)}
          </p>
          {line.reason && (
            <p className="text-metadata text-muted-foreground">{line.reason}</p>
          )}
        </>
      ),
      unit:
        line.unitAmount === null
          ? '—'
          : `${line.quantity} × ${money(line.unitAmount)}`,
      amount: line.amount,
    }))
    .concat(
      invoice.adjustments.map((adjustment) => ({
        id: adjustment.id,
        kind: t('invoices:adjustments'),
        description: (
          <>
            <p className="break-words">{adjustment.description}</p>
            <p className="text-metadata text-muted-foreground">
              {adjustment.reason} · {formatInstant(adjustment.createdAt)}
            </p>
          </>
        ),
        unit: '—',
        amount: adjustment.amount,
      })),
    );

  const columns: DataTableColumn<Row>[] = [
    { id: 'kind', header: t('invoices:lineKind'), cell: (row) => row.kind },
    {
      id: 'description',
      header: t('invoices:description'),
      cell: (row) => <div className="min-w-0">{row.description}</div>,
    },
    {
      id: 'unit',
      align: 'end',
      header: t('invoices:unitAmount'),
      cell: (row) => row.unit,
    },
    {
      id: 'amount',
      align: 'end',
      header: t('invoices:amount'),
      cell: (row) => money(row.amount),
    },
  ];

  return (
    <section className="space-y-form">
      <h2 className="text-section-title">{t('invoices:lines')}</h2>
      <DataTable
        label={t('invoices:lines')}
        data={lines}
        columns={columns}
        getRowId={(line) => line.id}
      />
    </section>
  );
};
