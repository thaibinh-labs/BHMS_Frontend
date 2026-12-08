import { useQuery } from '@tanstack/react-query';
import { HandCoins } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  FilterSelect,
  SummaryCard,
  TableActionButton,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { Input, MoneyInput } from '@/components/ui/input';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useUrlFilters } from '@/lib/use-url-filters';

import { invoiceKeys } from '../api/invoice-keys';
import {
  debtSearchSchema,
  type DebtRow,
  type DebtSearchInput,
} from '../api/payment-contracts';
import { paymentsApi } from '../api/payments';
import { usePrivateFilter } from '../hooks/use-private-filter';
import { invoiceDetailHref } from '../lib/invoice-links';

import { InvoicesViewTabs } from './invoices-view-tabs';
import { RecordPaymentDialog } from './record-payment-dialog';

const pageSize = 20;

/** The filters that live in the URL. The recipient name is personal data and does not. */
const urlFilters = [
  'roomCode',
  'overdueOnly',
  'dueFrom',
  'dueTo',
  'minOutstanding',
  'maxOutstanding',
] as const;
type Draft = Record<(typeof urlFilters)[number], string>;

const searchOf = (filters: Draft, recipient: string) => ({
  ...filters,
  overdueOnly: filters.overdueOnly === 'true' ? true : null,
  recipient,
});

/** Issued invoices that still owe money, oldest due date first, with their totals. */
export const DebtList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [paying, setPaying] = React.useState<DebtRow>();
  const {
    page,
    applied,
    criteria: key,
    active,
    draft,
    setDraft,
    apply: write,
    empty,
    setPage,
  } = useUrlFilters(urlFilters);
  const recipient = usePrivateFilter();
  const [error, setError] = React.useState<string>();

  const parsed = debtSearchSchema.safeParse({
    ...searchOf(applied, recipient.applied.text),
    page,
    pageSize,
  });
  const criteria: DebtSearchInput | undefined = parsed.success
    ? searchOf(applied, recipient.applied.text)
    : undefined;
  const enabled = can('invoice.read') && Boolean(criteria);

  const query = useQuery({
    queryKey: invoiceKeys.debt(actor, propertyId, {
      criteria: key,
      recipient: recipient.applied.id,
      page,
    }),
    queryFn: ({ signal }) =>
      paymentsApi.debt(propertyId, { ...criteria, page, pageSize }, signal),
    enabled,
  });
  const totals = useQuery({
    queryKey: invoiceKeys.debtTotals(actor, propertyId, {
      criteria: key,
      recipient: recipient.applied.id,
    }),
    queryFn: ({ signal }) =>
      paymentsApi.debtTotals(propertyId, criteria as DebtSearchInput, signal),
    enabled,
  });

  const apply = (next: Draft, name: string) => {
    const check = debtSearchSchema.safeParse(searchOf(next, name));
    setError(
      check.success
        ? undefined
        : formatValidationIssue(check.error.issues[0], t),
    );
    if (!check.success) return;

    recipient.apply(name);
    write(next);
  };

  const filtered = active || recipient.applied.id !== 'none';
  const money = (amount: string) => (
    <span className="block text-right tabular-nums">
      {formatMoney(amount, language)}
    </span>
  );

  const columns: DataTableColumn<DebtRow>[] = [
    {
      id: 'code',
      header: t('invoices:code'),
      cell: (row) => (
        <TablePrimaryLink href={invoiceDetailHref(propertyId, row.invoiceId)}>
          <span className="break-words font-medium">{row.code}</span>
        </TablePrimaryLink>
      ),
    },
    { id: 'room', header: t('invoices:room'), cell: (row) => row.roomCode },
    {
      id: 'recipient',
      header: t('invoices:recipient'),
      cell: (row) => row.recipientName,
    },
    {
      id: 'month',
      header: t('invoices:month'),
      cell: (row) => monthLabel(row.month),
    },
    {
      id: 'dueDate',
      header: t('invoices:dueDate'),
      cell: (row) => (
        <div>
          {formatDay(row.dueDate)}
          {row.overdue && (
            <p className="text-metadata font-medium text-destructive-text">
              {t('invoices:overdue')}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'total',
      header: t('invoices:total'),
      cell: (row) => money(row.total),
    },
    {
      id: 'paid',
      header: t('invoices:paidAmount'),
      cell: (row) => money(row.paid),
    },
    {
      id: 'outstanding',
      header: t('invoices:outstanding'),
      cell: (row) => money(row.outstanding),
    },
  ];

  const date = (name: 'dueFrom' | 'dueTo', label: string) => (
    <div className="min-w-0">
      <DatePicker
        label={label}
        name={name}
        value={draft[name]}
        timeZone="Asia/Ho_Chi_Minh"
        onValueChange={(value) =>
          setDraft((current) => ({ ...current, [name]: value }))
        }
      />
    </div>
  );
  const amount = (name: 'minOutstanding' | 'maxOutstanding', label: string) => (
    <label className="grid min-w-0 gap-2 text-body font-medium">
      {label}
      <MoneyInput
        className="min-h-11"
        maxLength={20}
        value={draft[name]}
        onValueChange={(value) =>
          setDraft((current) => ({ ...current, [name]: value }))
        }
      />
    </label>
  );

  const figure = 'text-section-title font-semibold tabular-nums';

  return (
    <PageShell
      title={t('invoices:debt')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:debt') },
      ]}
    >
      <InvoicesViewTabs propertyId={propertyId} view="debt" />
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('invoices:searchDebt')}
            className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft, recipient.draft);
            }}
          >
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('invoices:room')}
              <Input
                className="min-h-11"
                maxLength={64}
                autoComplete="off"
                value={draft.roomCode}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    roomCode: event.target.value,
                  }))
                }
              />
            </label>
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('invoices:recipient')}
              <Input
                className="min-h-11"
                maxLength={200}
                autoComplete="off"
                value={recipient.draft}
                onChange={(event) => recipient.setDraft(event.target.value)}
              />
            </label>
            <FilterSelect
              label={t('invoices:overdue')}
              value={draft.overdueOnly}
              anyLabel={t('invoices:all')}
              options={[{ value: 'true', label: t('invoices:overdueOnly') }]}
              onChange={(overdueOnly) =>
                setDraft((current) => ({ ...current, overdueOnly }))
              }
            />
            {date('dueFrom', t('invoices:dueFrom'))}
            {date('dueTo', t('invoices:dueTo'))}
            {amount('minOutstanding', t('invoices:owedFrom'))}
            {amount('maxOutstanding', t('invoices:owedTo'))}
            <div className="flex min-w-0 flex-wrap gap-toolbar sm:self-end">
              <Button action="search" type="submit" className="min-h-11" />
              {filtered && (
                <Button
                  action="clearFilters"
                  type="button"
                  className="min-h-11"
                  onClick={() => {
                    setDraft(empty);
                    recipient.setDraft('');
                    apply(empty, '');
                  }}
                />
              )}
            </div>
            <p
              role={error ? 'alert' : undefined}
              className="text-body font-medium text-destructive-text empty:hidden sm:col-span-2 lg:col-span-4"
            >
              {error}
            </p>
          </form>
        }
      >
        {totals.data && (
          <div className="grid gap-form sm:grid-cols-3">
            <SummaryCard title={t('invoices:invoicesOwing')}>
              <p className={figure}>{totals.data.invoiceCount}</p>
            </SummaryCard>
            <SummaryCard title={t('invoices:outstanding')}>
              <p className={figure}>
                {formatMoney(totals.data.outstanding, language)}
              </p>
            </SummaryCard>
            <SummaryCard
              title={t('invoices:overdueAmount')}
              tone={BigInt(totals.data.overdue) > 0n ? 'warning' : undefined}
            >
              <p className={figure}>
                {formatMoney(totals.data.overdue, language)}
              </p>
            </SummaryCard>
          </div>
        )}
        <QueryList
          query={query}
          items={(data) => data.items}
          empty={
            <EmptyState
              title={
                page > 1
                  ? t('common:noDataOnThisPage')
                  : filtered
                    ? t('invoices:noMatchingDebt')
                    : t('invoices:nothingOwedYet')
              }
              description={filtered ? t('invoices:tryOtherFilters') : undefined}
              action={
                page > 1 ? (
                  <Button action="firstPage" onClick={() => setPage(1)}>
                    {t('common:goToFirstPage')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('invoices:debtList')}
              data={items}
              columns={columns}
              getRowId={(row) => row.invoiceId}
              pagination={{
                page,
                pageSize,
                totalRecords: data.totalCount,
                totalPages: Math.max(1, Math.ceil(data.totalCount / pageSize)),
              }}
              onPageChange={setPage}
              rowActions={(row) => (
                <>
                  {can('payment.record') && (
                    <TableActionButton
                      icon={HandCoins}
                      label={t('invoices:recordPaymentFor', {
                        code: row.code,
                      })}
                      tooltip={t('invoices:recordPayment')}
                      onClick={() => setPaying(row)}
                    />
                  )}
                  <TableDetailLink
                    label={t('invoices:viewInvoice', { code: row.code })}
                    to={invoiceDetailHref(propertyId, row.invoiceId)}
                  />
                </>
              )}
            />
          )}
        </QueryList>
      </PageContent>
      {paying && (
        <RecordPaymentDialog
          propertyId={propertyId}
          invoice={{
            id: paying.invoiceId,
            contractId: paying.contractId,
            contractCode: paying.contractCode,
            outstanding: paying.outstanding,
          }}
          onRecorded={() => setPaying(undefined)}
          close={() => setPaying(undefined)}
        />
      )}
    </PageShell>
  );
};
