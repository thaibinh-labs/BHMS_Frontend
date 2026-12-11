import type { DataTableColumn } from '@/components/data-display';
import { businessTimeZone } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';

import type {
  DebtRow,
  DepositRow,
  RevenueRow,
} from '../api/financial-contracts';
import { useRecordLinks } from '../lib/record-links';
import type { FinancialReportId } from '../lib/report-filters';

import { RecordLink } from './record-link';

export type AnyFinancialRow = RevenueRow | DebtRow | DepositRow;
type AnyRow = AnyFinancialRow;

export const kindLabel = {
  collected: 'reports:kindCollected',
  refunded: 'reports:kindRefunded',
  invoiced: 'reports:kindInvoiced',
  unallocated: 'reports:kindUnallocated',
} as const;
export const methodLabel = {
  cash: 'reports:methodCash',
  bank_transfer: 'reports:methodBank',
} as const;
export const bucketLabel = {
  days_1_7: 'reports:overdue1To7',
  days_8_30: 'reports:overdue8To30',
  over_30: 'reports:overdueOver30',
} as const;

/** The columns of one money list; a record opens in its own module when the caller may read it. */
export const useFinancialColumns = (report: FinancialReportId) => {
  const t = useTranslate();
  const language = useLanguage();
  const links = useRecordLinks();
  const day = (value: string) => formatDay(value, businessTimeZone);
  const money = (value: string) => formatMoney(value, language);
  const hidden = t('reports:notVisible');

  const columns = {
    revenue: [
      {
        id: 'date',
        header: t('reports:dateColumn'),
        cell: (row: RevenueRow) => day(row.date),
      },
      {
        id: 'kind',
        header: t('reports:kind'),
        cell: (row: RevenueRow) => t(kindLabel[row.kind]),
      },
      {
        id: 'code',
        header: t('reports:codeColumn'),
        cell: (row: RevenueRow) => (
          <RecordLink
            href={
              row.kind === 'invoiced'
                ? links.invoice(row.propertyId, row.id)
                : row.paymentId
                  ? links.payment(row.propertyId, row.paymentId)
                  : null
            }
          >
            {row.code}
          </RecordLink>
        ),
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: RevenueRow) => row.roomCode ?? '—',
      },
      {
        id: 'method',
        header: t('reports:methodColumn'),
        cell: (row: RevenueRow) =>
          row.method ? t(methodLabel[row.method]) : '—',
      },
      {
        id: 'reference',
        header: t('reports:referenceColumn'),
        cell: (row: RevenueRow) => row.reference ?? '—',
      },
      {
        id: 'counterparty',
        header: t('reports:counterpartyColumn'),
        cell: (row: RevenueRow) => row.counterparty ?? hidden,
      },
      {
        id: 'amount',
        header: t('reports:amountColumn'),
        align: 'end' as const,
        cell: (row: RevenueRow) => money(row.amount),
      },
    ] satisfies DataTableColumn<RevenueRow>[],
    debt: [
      {
        id: 'invoice',
        header: t('reports:invoiceColumn'),
        cell: (row: DebtRow) => (
          <RecordLink href={links.invoice(row.propertyId, row.invoiceId)}>
            {row.code}
          </RecordLink>
        ),
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: DebtRow) => row.roomCode,
      },
      {
        id: 'recipient',
        header: t('reports:recipientColumn'),
        cell: (row: DebtRow) => row.recipientName ?? hidden,
      },
      {
        id: 'month',
        header: t('reports:monthColumn2'),
        cell: (row: DebtRow) => row.month,
      },
      {
        id: 'due',
        header: t('reports:dueDateColumn'),
        cell: (row: DebtRow) => day(row.dueDate),
      },
      {
        id: 'overdue',
        header: t('reports:overdueDaysColumn'),
        cell: (row: DebtRow) =>
          row.overdue
            ? t('reports:overdueDaysValue', { v0: row.overdueDays })
            : t('reports:onTime'),
      },
      {
        id: 'total',
        header: t('reports:totalColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.total),
      },
      {
        id: 'paid',
        header: t('reports:paidColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.paid),
      },
      {
        id: 'outstanding',
        header: t('reports:outstandingColumn'),
        align: 'end' as const,
        cell: (row: DebtRow) => money(row.outstanding),
      },
    ] satisfies DataTableColumn<DebtRow>[],
    deposits: [
      {
        id: 'contract',
        header: t('reports:contract'),
        cell: (row: DepositRow) => (
          <RecordLink
            href={links.contract(row.propertyId, row.contractId, 'tien-coc')}
          >
            {row.contractCode}
          </RecordLink>
        ),
      },
      {
        id: 'room',
        header: t('reports:room'),
        cell: (row: DepositRow) => row.roomCode,
      },
      {
        id: 'collected',
        header: t('reports:collectedOnColumn'),
        cell: (row: DepositRow) => day(row.collectedOn),
      },
      {
        id: 'method',
        header: t('reports:methodColumn'),
        cell: (row: DepositRow) => t(methodLabel[row.method]),
      },
      {
        id: 'amount',
        header: t('reports:amountColumn'),
        align: 'end' as const,
        cell: (row: DepositRow) => money(row.amount),
      },
    ] satisfies DataTableColumn<DepositRow>[],
  }[report] as DataTableColumn<AnyRow>[];

  return columns;
};
