import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { MonthSelect } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { businessToday, monthLabel } from '@/lib/business-date';
import { formatDay, formatMoney } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { useUrlFilters } from '@/lib/use-url-filters';

import {
  invoiceSearchSchema,
  invoiceStatusValues,
  type InvoiceSearch,
  type InvoiceSummary,
} from '../api/invoice-contracts';
import { invoiceKeys } from '../api/invoice-keys';
import { invoicesApi } from '../api/invoices';
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  settlementStatusLabel,
  settlementStatusTone,
} from '../lib/invoice-labels';
import { invoiceDetailHref } from '../lib/invoice-links';

import { DraftsDialog } from './drafts-dialog';

const pageSize = 20;

// Opaque id per submitted recipient name: the query key must not carry the name itself.
let submissions = 0;

/** The filters that live in the URL. The recipient name is personal data and does not. */
const urlFilters = [
  'code',
  'roomCode',
  'month',
  'status',
  'dueFrom',
  'dueTo',
] as const;
type Draft = Record<(typeof urlFilters)[number], string>;

/** The invoices of one Property, newest month first. */
export const InvoiceList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const canManage = can('invoice.manage');
  const [drafting, setDrafting] = React.useState(false);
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
  // The recipient name stays in memory only: never in the URL or the key.
  const [recipientDraft, setRecipientDraft] = React.useState('');
  const [recipient, setRecipient] = React.useState<{
    id: 'none' | number;
    name: string;
  }>({ id: 'none', name: '' });
  const [error, setError] = React.useState<string>();

  const parsed = invoiceSearchSchema.safeParse({
    ...applied,
    recipient: recipient.name,
    page,
    pageSize,
  });
  const criteria: InvoiceSearch | undefined = parsed.success
    ? parsed.data
    : undefined;

  const query = useQuery({
    queryKey: invoiceKeys.search(actor, propertyId, {
      criteria: key,
      recipient: recipient.id,
      page,
    }),
    queryFn: ({ signal }) =>
      invoicesApi.search(propertyId, criteria as InvoiceSearch, signal),
    enabled: can('invoice.read') && Boolean(criteria),
  });

  const apply = (next: Draft, name: string) => {
    const check = invoiceSearchSchema.safeParse({ ...next, recipient: name });
    setError(
      check.success
        ? undefined
        : formatValidationIssue(check.error.issues[0], t),
    );
    if (!check.success) return;

    setRecipient(
      name.trim()
        ? { id: (submissions += 1), name: name.trim() }
        : { id: 'none', name: '' },
    );
    write(next);
  };

  const filtered = active || recipient.id !== 'none';
  const money = (amount: string) => (
    <span className="block text-right tabular-nums">
      {formatMoney(amount, language)}
    </span>
  );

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
      id: 'room',
      header: t('invoices:room'),
      cell: (invoice) => invoice.roomCode,
    },
    {
      id: 'recipient',
      header: t('invoices:recipient'),
      cell: (invoice) => invoice.recipientName,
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
      id: 'dueDate',
      header: t('invoices:dueDate'),
      cell: (invoice) => (
        <div>
          {formatDay(invoice.dueDate)}
          {invoice.overdue && (
            <p className="text-metadata font-medium text-destructive-text">
              {t('invoices:overdue')}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: t('common:status'),
      // An issued invoice is read by what is still owed; the others by their own status.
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

  const text = (name: 'code' | 'roomCode', label: string) => (
    <label className="grid min-w-0 gap-2 text-body font-medium">
      {label}
      <Input
        className="min-h-11"
        maxLength={64}
        autoComplete="off"
        value={draft[name]}
        onChange={(event) =>
          setDraft((current) => ({ ...current, [name]: event.target.value }))
        }
      />
    </label>
  );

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

  return (
    <PageShell
      title={t('invoices:invoices')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('invoices:invoices') },
      ]}
      actions={
        canManage
          ? [
              {
                id: 'generate-drafts',
                kind: 'command' as const,
                label: t('invoices:generateMonthlyInvoices'),
                shortLabel: t('invoices:generateMonthlyInvoices'),
                icon: <Plus aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setDrafting(true),
              },
            ]
          : []
      }
    >
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('invoices:searchInvoices')}
            className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft, recipientDraft);
            }}
          >
            {text('code', t('invoices:code'))}
            {text('roomCode', t('invoices:room'))}
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('invoices:recipient')}
              <Input
                className="min-h-11"
                maxLength={200}
                autoComplete="off"
                value={recipientDraft}
                onChange={(event) => setRecipientDraft(event.target.value)}
              />
            </label>
            <MonthSelect
              label={t('invoices:month')}
              value={draft.month}
              around={businessToday().slice(0, 7)}
              anyLabel={t('invoices:all')}
              onChange={(month) =>
                setDraft((current) => ({ ...current, month }))
              }
            />
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('common:status')}
              <Select
                value={draft.status || SELECT_EMPTY_VALUE}
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    status: value === SELECT_EMPTY_VALUE ? '' : value,
                  }))
                }
              >
                <SelectTrigger className="min-h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SELECT_EMPTY_VALUE}>
                    {t('invoices:all')}
                  </SelectItem>
                  {invoiceStatusValues.map((status) => (
                    <SelectItem key={status} value={status}>
                      {invoiceStatusLabel(status, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            {date('dueFrom', t('invoices:dueFrom'))}
            {date('dueTo', t('invoices:dueTo'))}
            <div className="flex min-w-0 flex-wrap gap-toolbar sm:pt-7">
              <Button action="search" type="submit" className="min-h-11" />
              {filtered && (
                <Button
                  action="clearFilters"
                  type="button"
                  onClick={() => {
                    setDraft(empty);
                    setRecipientDraft('');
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
        <QueryList
          query={query}
          items={(data) => data.items}
          empty={
            <EmptyState
              title={
                page > 1
                  ? t('common:noDataOnThisPage')
                  : filtered
                    ? t('invoices:noMatchingInvoices')
                    : t('invoices:noInvoicesYet')
              }
              description={
                filtered
                  ? t('invoices:tryOtherFilters')
                  : t('invoices:noInvoicesYetHelp')
              }
              action={
                page > 1 ? (
                  <Button action="firstPage" onClick={() => setPage(1)}>
                    {t('common:goToFirstPage')}
                  </Button>
                ) : !filtered && canManage ? (
                  <Button action="add" onClick={() => setDrafting(true)}>
                    {t('invoices:generateMonthlyInvoices')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('invoices:invoiceList')}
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
              rowActions={(invoice) => (
                <TableDetailLink
                  label={t('invoices:viewInvoice', {
                    code: invoice.code ?? t('invoices:statusDraft'),
                  })}
                  to={invoiceDetailHref(propertyId, invoice.id)}
                />
              )}
            />
          )}
        </QueryList>
      </PageContent>
      {drafting && (
        <DraftsDialog
          propertyId={propertyId}
          close={() => setDrafting(false)}
        />
      )}
    </PageShell>
  );
};
