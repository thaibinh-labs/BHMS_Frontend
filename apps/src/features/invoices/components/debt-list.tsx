import { skipToken, useQuery } from '@tanstack/react-query';
import { HandCoins } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  FilterBar,
  FilterDate,
  FilterField,
  FilterRange,
  FilterSelect,
  FilterText,
  SummaryCard,
  TableActionButton,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { MoneyInput } from '@/components/ui/input';
import { debtApi } from '@/features/invoices/api/debt';
import { monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useFilterCheck } from '@/lib/use-filter-check';
import { useUrlFilters } from '@/lib/use-url-filters';

import {
  debtSearchSchema,
  type DebtRow,
  type DebtSearchInput,
} from '../api/debt-contracts';
import { invoiceKeys } from '../api/invoice-keys';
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
    change,
    apply: write,
    empty,
    setPage,
  } = useUrlFilters(urlFilters);
  const recipient = usePrivateFilter();
  const { error, check } = useFilterCheck();

  const parsed = debtSearchSchema.safeParse({
    ...searchOf(applied, recipient.applied.text),
    page,
    pageSize,
  });
  const criteria: DebtSearchInput | undefined = parsed.success
    ? searchOf(applied, recipient.applied.text)
    : undefined;
  const search = can('invoice.read') ? criteria : undefined;

  const query = useQuery({
    queryKey: invoiceKeys.debt(actor, propertyId, {
      criteria: key,
      recipient: recipient.applied.id,
      page,
    }),
    queryFn: search
      ? ({ signal }) =>
          debtApi.search(propertyId, { ...search, page, pageSize }, signal)
      : skipToken,
  });
  const totals = useQuery({
    queryKey: invoiceKeys.debtTotals(actor, propertyId, {
      criteria: key,
      recipient: recipient.applied.id,
    }),
    queryFn: search
      ? ({ signal }) => debtApi.totals(propertyId, search, signal)
      : skipToken,
  });

  const apply = (next: Draft, name: string) => {
    if (!check(debtSearchSchema.safeParse(searchOf(next, name)))) return;

    recipient.apply(name);
    write(next);
  };

  const filtered = active || recipient.applied.id !== 'none';
  const money = (amount: string) => formatMoney(amount, language);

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
      align: 'end',
      header: t('invoices:total'),
      cell: (row) => money(row.total),
    },
    {
      id: 'paid',
      align: 'end',
      header: t('invoices:paidAmount'),
      cell: (row) => money(row.paid),
    },
    {
      id: 'outstanding',
      align: 'end',
      header: t('invoices:outstanding'),
      cell: (row) => money(row.outstanding),
    },
  ];

  const amount = (name: 'minOutstanding' | 'maxOutstanding', label: string) => (
    <FilterField label={label}>
      <MoneyInput
        maxLength={20}
        value={draft[name]}
        onValueChange={(value) => change(name, value)}
      />
    </FilterField>
  );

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
          <FilterBar
            label={t('invoices:searchDebt')}
            filtered={filtered}
            error={error}
            advancedCount={
              [
                applied.dueFrom || applied.dueTo,
                applied.minOutstanding || applied.maxOutstanding,
              ].filter(Boolean).length
            }
            onSubmit={() => apply(draft, recipient.draft)}
            onClear={() => {
              setDraft(empty);
              recipient.setDraft('');
              apply(empty, '');
            }}
            advanced={
              <>
                <FilterRange label={t('invoices:dueDate')}>
                  <FilterDate
                    label={t('invoices:dueFrom')}
                    name="dueFrom"
                    value={draft.dueFrom}
                    onChange={(value) => change('dueFrom', value)}
                  />
                  <FilterDate
                    label={t('invoices:dueTo')}
                    name="dueTo"
                    value={draft.dueTo}
                    onChange={(value) => change('dueTo', value)}
                  />
                </FilterRange>
                <FilterRange label={t('invoices:outstanding')}>
                  {amount('minOutstanding', t('invoices:owedFrom'))}
                  {amount('maxOutstanding', t('invoices:owedTo'))}
                </FilterRange>
              </>
            }
          >
            <FilterText
              label={t('invoices:room')}
              maxLength={64}
              value={draft.roomCode}
              onChange={(value) => change('roomCode', value)}
            />
            <FilterText
              label={t('invoices:recipient')}
              maxLength={200}
              value={recipient.draft}
              onChange={recipient.setDraft}
            />
            <FilterSelect
              label={t('invoices:overdue')}
              value={draft.overdueOnly}
              anyLabel={t('invoices:all')}
              options={[{ value: 'true', label: t('invoices:overdueOnly') }]}
              onChange={(overdueOnly) => change('overdueOnly', overdueOnly)}
            />
          </FilterBar>
        }
      >
        {totals.data && (
          <div className="grid gap-form sm:grid-cols-3">
            <SummaryCard
              title={t('invoices:invoicesOwing')}
              value={totals.data.invoiceCount}
            />
            <SummaryCard
              title={t('invoices:outstanding')}
              value={formatMoney(totals.data.outstanding, language)}
            />
            <SummaryCard
              title={t('invoices:overdueAmount')}
              tone={BigInt(totals.data.overdue) > 0n ? 'warning' : undefined}
              value={formatMoney(totals.data.overdue, language)}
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
