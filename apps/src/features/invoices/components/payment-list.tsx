import { skipToken, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import {
  DataTable,
  FilterBar,
  FilterDate,
  FilterRange,
  FilterSelect,
  FilterText,
  StatusBadge,
  SummaryCard,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { businessToday } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useFilterCheck } from '@/lib/use-filter-check';
import { useUrlFilters } from '@/lib/use-url-filters';

import { invoiceKeys } from '../api/invoice-keys';
import {
  paymentMethodValues,
  paymentSearchSchema,
  paymentStatusValues,
  type PaymentSearchInput,
  type PaymentSummary,
} from '../api/payment-contracts';
import { paymentsApi } from '../api/payments';
import {
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusTone,
} from '../lib/invoice-labels';
import { paymentDetailHref } from '../lib/invoice-links';

import { InvoicesViewTabs } from './invoices-view-tabs';
import { RecordPaymentDialog } from './record-payment-dialog';

const pageSize = 20;

/** Payment filters hold no personal data, so all of them live in the URL. */
const urlFilters = [
  'code',
  'from',
  'to',
  'method',
  'status',
  'unallocatedOnly',
] as const;
type Draft = Record<(typeof urlFilters)[number], string>;

const searchOf = (filters: Draft) => ({
  ...filters,
  unallocatedOnly: filters.unallocatedOnly === 'true' ? true : null,
});

/** The payments of one Property, newest first, with their totals; opens on this month's. */
export const PaymentList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const allowed = can('payment.record');
  const navigate = useNavigate();
  const [recording, setRecording] = React.useState(false);
  const {
    page,
    applied,
    criteria: key,
    active,
    draft,
    setDraft,
    change,
    apply: write,
    empty,
    setPage,
  } = useUrlFilters(urlFilters, {
    from: `${businessToday().slice(0, 7)}-01`,
  });
  const { error, check } = useFilterCheck();

  const parsed = paymentSearchSchema.safeParse({
    ...searchOf(applied),
    page,
    pageSize,
  });
  const criteria: PaymentSearchInput | undefined = parsed.success
    ? parsed.data
    : undefined;

  const query = useQuery({
    queryKey: invoiceKeys.paymentSearch(actor, propertyId, {
      criteria: key,
      page,
    }),
    queryFn:
      criteria && allowed
        ? ({ signal }) => paymentsApi.search(propertyId, criteria, signal)
        : skipToken,
  });
  const totals = useQuery({
    queryKey: invoiceKeys.paymentTotals(actor, propertyId, key),
    // The schema drops the page fields the totals do not take.
    queryFn:
      criteria && allowed
        ? ({ signal }) => paymentsApi.totals(propertyId, criteria, signal)
        : skipToken,
  });

  const apply = (next: Draft) => {
    if (check(paymentSearchSchema.safeParse(searchOf(next)))) write(next);
  };

  const money = (amount: string) => formatMoney(amount, language);

  const columns: DataTableColumn<PaymentSummary>[] = [
    {
      id: 'code',
      header: t('invoices:paymentCode'),
      cell: (payment) => (
        <TablePrimaryLink href={paymentDetailHref(propertyId, payment.id)}>
          <span className="break-words font-medium">{payment.code}</span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'date',
      header: t('invoices:paymentDate'),
      cell: (payment) => formatDay(payment.paymentDate),
    },
    {
      id: 'contract',
      header: t('invoices:contract'),
      cell: (payment) => payment.contractCode ?? '—',
    },
    {
      id: 'method',
      header: t('invoices:method'),
      cell: (payment) => (
        <div>
          {paymentMethodLabel(payment.method, t)}
          {payment.reference && (
            <p className="break-words text-metadata text-muted-foreground">
              {payment.reference}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'amount',
      align: 'end',
      header: t('invoices:amount'),
      cell: (payment) => money(payment.amount),
    },
    {
      id: 'unallocated',
      align: 'end',
      header: t('invoices:unallocated'),
      cell: (payment) => money(payment.unallocated),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (payment) => (
        <StatusBadge
          label={paymentStatusLabel(payment.status, t)}
          tone={paymentStatusTone(payment.status)}
        />
      ),
    },
  ];

  return (
    <PageShell
      title={t('invoices:payments')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:payments') },
      ]}
      actions={
        allowed
          ? [
              {
                id: 'record-payment',
                kind: 'command' as const,
                label: t('invoices:recordPayment'),
                shortLabel: t('invoices:recordPayment'),
                icon: <Plus aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setRecording(true),
              },
            ]
          : []
      }
    >
      <InvoicesViewTabs propertyId={propertyId} view="payments" />
      {!allowed ? (
        <ForbiddenState />
      ) : (
        <PageContent
          toolbar={
            <FilterBar
              label={t('invoices:searchPayments')}
              filtered={active}
              error={error}
              advancedCount={
                [applied.method, applied.unallocatedOnly].filter(Boolean).length
              }
              onSubmit={() => apply(draft)}
              onClear={() => {
                setDraft(empty);
                apply(empty);
              }}
              advanced={
                <>
                  <FilterSelect
                    label={t('invoices:method')}
                    value={draft.method}
                    anyLabel={t('invoices:all')}
                    options={paymentMethodValues.map((method) => ({
                      value: method,
                      label: paymentMethodLabel(method, t),
                    }))}
                    onChange={(value) => change('method', value)}
                  />
                  <FilterSelect
                    label={t('invoices:allocation')}
                    value={draft.unallocatedOnly}
                    anyLabel={t('invoices:all')}
                    options={[
                      { value: 'true', label: t('invoices:withUnallocated') },
                    ]}
                    onChange={(value) => change('unallocatedOnly', value)}
                  />
                </>
              }
            >
              <FilterText
                label={t('invoices:paymentCode')}
                maxLength={64}
                value={draft.code}
                onChange={(value) => change('code', value)}
              />
              <FilterRange label={t('invoices:paymentDate')}>
                <FilterDate
                  label={t('invoices:paidFrom')}
                  name="from"
                  value={draft.from}
                  onChange={(value) => change('from', value)}
                />
                <FilterDate
                  label={t('invoices:paidTo')}
                  name="to"
                  value={draft.to}
                  onChange={(value) => change('to', value)}
                />
              </FilterRange>
              <FilterSelect
                label={t('common:status')}
                value={draft.status}
                anyLabel={t('invoices:all')}
                options={paymentStatusValues.map((status) => ({
                  value: status,
                  label: paymentStatusLabel(status, t),
                }))}
                onChange={(value) => change('status', value)}
              />
            </FilterBar>
          }
        >
          {totals.data && (
            <div className="grid gap-form sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                title={t('invoices:paymentCount')}
                value={totals.data.count}
              />
              <SummaryCard
                title={t('invoices:totalCollected')}
                value={formatMoney(totals.data.total, language)}
              />
              <SummaryCard
                title={t('invoices:methodCash')}
                value={formatMoney(totals.data.cash, language)}
              />
              <SummaryCard
                title={t('invoices:methodTransfer')}
                value={formatMoney(totals.data.bankTransfer, language)}
              />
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
                    : active
                      ? t('invoices:noMatchingPayments')
                      : t('invoices:noPaymentsYet')
                }
                description={
                  active
                    ? t('invoices:tryOtherFilters')
                    : t('invoices:noPaymentsYetHelp')
                }
                action={
                  page > 1 ? (
                    <Button action="firstPage" onClick={() => setPage(1)}>
                      {t('common:goToFirstPage')}
                    </Button>
                  ) : !active ? (
                    <Button action="add" onClick={() => setRecording(true)}>
                      {t('invoices:recordPayment')}
                    </Button>
                  ) : undefined
                }
              />
            }
          >
            {(items, data) => (
              <DataTable
                label={t('invoices:paymentList')}
                data={items}
                columns={columns}
                getRowId={(payment) => payment.id}
                pagination={{
                  page,
                  pageSize,
                  totalRecords: data.totalCount,
                }}
                onPageChange={setPage}
                rowActions={(payment) => (
                  <TableDetailLink
                    label={t('invoices:viewPayment', { code: payment.code })}
                    to={paymentDetailHref(propertyId, payment.id)}
                  />
                )}
              />
            )}
          </QueryList>
        </PageContent>
      )}
      {recording && (
        <RecordPaymentDialog
          propertyId={propertyId}
          onRecorded={(id) => navigate(paymentDetailHref(propertyId, id))}
          close={() => setRecording(false)}
        />
      )}
    </PageShell>
  );
};
