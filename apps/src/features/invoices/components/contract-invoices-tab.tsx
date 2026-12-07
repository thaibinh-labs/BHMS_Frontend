import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  SummaryCard,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { EmptyState, QueryList } from '@/components/states';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import type { InvoiceSummary } from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import { paymentsApi } from '../api/payments';
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  settlementStatusLabel,
  settlementStatusTone,
} from '../lib/invoice-labels';
import { invoiceDetailHref } from '../lib/invoice-links';

const pageSize = 10;

/** A Contract's invoices, newest month first, and what it still owes. */
export const ContractInvoicesTab = ({
  propertyId,
  contractId,
  action,
}: {
  propertyId: string;
  contractId: string;
  /** Shown above the list, such as making the settlement invoice of an ended Contract. */
  action?: React.ReactNode;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const [page, setPage] = React.useState(1);

  const debt = useQuery({
    queryKey: invoiceKeys.contractDebt(actor, propertyId, contractId),
    queryFn: ({ signal }) =>
      paymentsApi.debtTotals(propertyId, { contractId }, signal),
  });
  const query = useQuery({
    queryKey: invoiceKeys.contractInvoices(actor, propertyId, contractId, page),
    queryFn: ({ signal }) =>
      invoicesApi.search(propertyId, { contractId, page, pageSize }, signal),
  });

  const money = (amount: string) => (
    <span className="block text-right tabular-nums">
      {formatMoney(amount, language)}
    </span>
  );
  const figure = 'text-section-title font-semibold tabular-nums';

  const columns: DataTableColumn<InvoiceSummary>[] = [
    {
      id: 'code',
      header: t('invoices:code'),
      cell: (invoice) => (
        <TablePrimaryLink href={invoiceDetailHref(propertyId, invoice.id)}>
          <span className="break-words font-medium">
            {invoice.code ?? t('invoices:statusDraft')}
          </span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'month',
      header: t('invoices:month'),
      cell: (invoice) =>
        invoice.isSettlement
          ? t('invoices:settlement')
          : monthLabel(invoice.month),
    },
    {
      id: 'dueDate',
      header: t('invoices:dueDate'),
      cell: (invoice) => formatDay(invoice.dueDate),
    },
    {
      id: 'total',
      header: t('invoices:total'),
      cell: (invoice) => money(invoice.total),
    },
    {
      id: 'outstanding',
      header: t('invoices:outstanding'),
      cell: (invoice) =>
        invoice.status === 'issued' ? money(invoice.outstanding) : '—',
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (invoice) =>
        invoice.status === 'issued' && invoice.settlementStatus ? (
          <StatusBadge
            label={settlementStatusLabel(invoice.settlementStatus, t)}
            tone={settlementStatusTone(invoice.settlementStatus)}
          />
        ) : (
          <StatusBadge
            label={invoiceStatusLabel(invoice.status, t)}
            tone={invoiceStatusTone(invoice.status)}
          />
        ),
    },
  ];

  return (
    <div className="space-y-section">
      {action}
      {debt.data && (
        <div className="grid gap-form sm:grid-cols-3">
          <SummaryCard title={t('invoices:invoicesOwing')}>
            <p className={figure}>{debt.data.invoiceCount}</p>
          </SummaryCard>
          <SummaryCard title={t('invoices:outstanding')}>
            <p className={figure}>
              {formatMoney(debt.data.outstanding, language)}
            </p>
          </SummaryCard>
          <SummaryCard
            title={t('invoices:overdueAmount')}
            tone={BigInt(debt.data.overdue) > 0n ? 'warning' : undefined}
          >
            <p className={figure}>{formatMoney(debt.data.overdue, language)}</p>
          </SummaryCard>
        </div>
      )}
      <QueryList
        query={query}
        items={(data) => data.items}
        empty={<EmptyState title={t('invoices:noContractInvoices')} />}
      >
        {(items, data) => (
          <DataTable
            label={t('invoices:contractInvoices')}
            data={items}
            columns={columns}
            getRowId={(invoice) => invoice.id}
            pagination={{
              page,
              pageSize,
              totalRecords: data.totalCount,
              totalPages: Math.max(1, Math.ceil(data.totalCount / pageSize)),
            }}
            onPageChange={setPage}
          />
        )}
      </QueryList>
    </div>
  );
};
