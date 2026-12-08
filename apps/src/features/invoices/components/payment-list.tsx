import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { useNavigate } from 'react-router';

import {
  DataTable,
  FilterSelect,
  StatusBadge,
  SummaryCard,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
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
    apply: write,
    empty,
    setPage,
  } = useUrlFilters(urlFilters, {
    from: `${businessToday().slice(0, 7)}-01`,
  });
  const [error, setError] = React.useState<string>();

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
    queryFn: ({ signal }) =>
      paymentsApi.search(propertyId, criteria as PaymentSearchInput, signal),
    enabled: allowed && Boolean(criteria),
  });
  const totals = useQuery({
    queryKey: invoiceKeys.paymentTotals(actor, propertyId, key),
    queryFn: ({ signal }) =>
      // The schema drops the page fields the totals do not take.
      paymentsApi.totals(propertyId, criteria as PaymentSearchInput, signal),
    enabled: allowed && Boolean(criteria),
  });

  const apply = (next: Draft) => {
    const check = paymentSearchSchema.safeParse(searchOf(next));
    setError(
      check.success
        ? undefined
        : formatValidationIssue(check.error.issues[0], t),
    );
    if (check.success) write(next);
  };

  const money = (amount: string) => (
    <span className="block text-right tabular-nums">
      {formatMoney(amount, language)}
    </span>
  );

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
      header: t('invoices:amount'),
      cell: (payment) => money(payment.amount),
    },
    {
      id: 'unallocated',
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

  const date = (name: 'from' | 'to', label: string) => (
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
  const choice = (
    name: 'method' | 'status' | 'unallocatedOnly',
    label: string,
    options: readonly { value: string; label: string }[],
  ) => (
    <FilterSelect
      label={label}
      value={draft[name]}
      anyLabel={t('invoices:all')}
      options={options}
      onChange={(value) =>
        setDraft((current) => ({ ...current, [name]: value }))
      }
    />
  );

  const figure = 'text-section-title font-semibold tabular-nums';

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
            <form
              role="search"
              aria-label={t('invoices:searchPayments')}
              className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(event) => {
                event.preventDefault();
                apply(draft);
              }}
            >
              <label className="grid min-w-0 gap-2 text-body font-medium">
                {t('invoices:paymentCode')}
                <Input
                  className="min-h-11"
                  maxLength={64}
                  autoComplete="off"
                  value={draft.code}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      code: event.target.value,
                    }))
                  }
                />
              </label>
              {date('from', t('invoices:paidFrom'))}
              {date('to', t('invoices:paidTo'))}
              {choice(
                'method',
                t('invoices:method'),
                paymentMethodValues.map((method) => ({
                  value: method,
                  label: paymentMethodLabel(method, t),
                })),
              )}
              {choice(
                'status',
                t('common:status'),
                paymentStatusValues.map((status) => ({
                  value: status,
                  label: paymentStatusLabel(status, t),
                })),
              )}
              {choice('unallocatedOnly', t('invoices:allocation'), [
                { value: 'true', label: t('invoices:withUnallocated') },
              ])}
              <div className="flex min-w-0 flex-wrap gap-toolbar sm:self-end">
                <Button action="search" type="submit" className="min-h-11" />
                {active && (
                  <Button
                    action="clearFilters"
                    type="button"
                    className="min-h-11"
                    onClick={() => {
                      setDraft(empty);
                      apply(empty);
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
            <div className="grid gap-form sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard title={t('invoices:paymentCount')}>
                <p className={figure}>{totals.data.count}</p>
              </SummaryCard>
              <SummaryCard title={t('invoices:totalCollected')}>
                <p className={figure}>
                  {formatMoney(totals.data.total, language)}
                </p>
              </SummaryCard>
              <SummaryCard title={t('invoices:methodCash')}>
                <p className={figure}>
                  {formatMoney(totals.data.cash, language)}
                </p>
              </SummaryCard>
              <SummaryCard title={t('invoices:methodTransfer')}>
                <p className={figure}>
                  {formatMoney(totals.data.bankTransfer, language)}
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
                  totalPages: Math.max(
                    1,
                    Math.ceil(data.totalCount / pageSize),
                  ),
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
