import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatDateTime, formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { formatValidationIssue } from '@/lib/i18n/validation';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import {
  depositMethodValues,
  depositSearchSchema,
  depositStatusValues,
  isEmptyDepositSearch,
  type DepositSummary,
} from '../api/contract-contracts';
import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';
import {
  depositMethodLabel,
  depositStatusLabel,
  depositStatusTone,
} from '../lib/contract-labels';
import { contractDetailHref } from '../lib/contract-links';

import { ContractsViewTabs } from './contracts-view-tabs';
import { RoomPicker } from './room-picker';

const pageSize = 20;

/** Deposit filters are not personal data, so all of them live in the URL. */
const filters = [
  'contractId',
  'roomId',
  'status',
  'method',
  'collectedFrom',
  'collectedTo',
] as const;
type Filter = (typeof filters)[number];
type Draft = Record<Filter, string>;

const draftFrom = (params: URLSearchParams): Draft =>
  Object.fromEntries(
    filters.map((name) => [name, params.get(name) ?? '']),
  ) as Draft;

/**
 * The deposits of one Property for reconciliation. Voided and held records are shown and
 * marked. It is read only: the actions live on the Contract.
 */
export const DepositList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const context = usePropertyContext();
  const [params, setParams] = useSearchParams();

  const page = Math.max(1, Number(params.get('page')) || 1);
  const applied = draftFrom(params);
  const [draft, setDraft] = React.useState(applied);
  const [error, setError] = React.useState<string>();

  const parsed = depositSearchSchema.safeParse({ ...applied, page, pageSize });
  const criteria = parsed.success ? parsed.data : undefined;

  const query = useQuery({
    queryKey: contractKeys.deposits(actor, propertyId, {
      criteria: filters.map((name) => applied[name]).join('|'),
      page,
    }),
    queryFn: ({ signal }) =>
      contractsApi.searchDeposits(propertyId, criteria ?? {}, signal),
    enabled: context.can('contract.read') && Boolean(criteria),
  });

  const apply = (next: Draft) => {
    const check = depositSearchSchema.safeParse(next);
    setError(
      check.success
        ? undefined
        : formatValidationIssue(check.error.issues[0], t),
    );
    if (!check.success) return;

    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        for (const key of filters)
          if (next[key]) copy.set(key, next[key]);
          else copy.delete(key);
        copy.delete('page');

        return copy;
      },
      { replace: true },
    );
  };

  const setPage = (next: number) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next > 1) copy.set('page', String(next));
        else copy.delete('page');

        return copy;
      },
      { replace: true },
    );

  const filtered = criteria ? !isEmptyDepositSearch(criteria) : false;
  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });

  const columns = [
    {
      id: 'collectedOn',
      header: t('contracts:collectedOn'),
      cell: (deposit: DepositSummary) => date(deposit.collectedOn),
    },
    {
      id: 'contract',
      header: t('contracts:code'),
      cell: (deposit: DepositSummary) => (
        <TablePrimaryLink
          href={contractDetailHref(propertyId, deposit.contractId, 'tien-coc')}
        >
          <span className="break-words font-medium">
            {deposit.contractCode}
          </span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'room',
      header: t('contracts:room'),
      cell: (deposit: DepositSummary) => deposit.roomCode,
    },
    {
      id: 'amount',
      header: t('contracts:amount'),
      cell: (deposit: DepositSummary) => (
        <span className="block text-right tabular-nums">
          {formatRent(deposit.amount, language)}
        </span>
      ),
    },
    {
      id: 'method',
      header: t('contracts:depositMethod'),
      cell: (deposit: DepositSummary) => depositMethodLabel(deposit.method, t),
    },
    {
      id: 'reference',
      header: t('contracts:reference'),
      cell: (deposit: DepositSummary) => deposit.reference ?? '—',
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (deposit: DepositSummary) => (
        <StatusBadge
          label={depositStatusLabel(deposit.status, t)}
          tone={depositStatusTone(deposit.status)}
        />
      ),
    },
    {
      id: 'voidReason',
      header: t('contracts:voidReason'),
      cell: (deposit: DepositSummary) => deposit.voidReason ?? '—',
    },
  ];

  const choice = (
    name: 'status' | 'method',
    label: string,
    emptyLabel: string,
    options: readonly { value: string; label: string }[],
  ) => (
    <label className="grid min-w-0 gap-2 text-sm">
      {label}
      <Select
        value={draft[name] || SELECT_EMPTY_VALUE}
        onValueChange={(value) =>
          setDraft((current) => ({
            ...current,
            [name]: value === SELECT_EMPTY_VALUE ? '' : value,
          }))
        }
      >
        <SelectTrigger className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SELECT_EMPTY_VALUE}>{emptyLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );

  return (
    <PageShell
      title={t('contracts:contracts')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('contracts:deposits') },
      ]}
    >
      <ContractsViewTabs propertyId={propertyId} view="deposits" />
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('contracts:searchDeposits')}
            className="grid min-w-0 items-end gap-form sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft);
            }}
          >
            <div className="min-w-0">
              <RoomPicker
                propertyId={propertyId}
                label={t('contracts:room')}
                value={draft.roomId}
                includeInactive
                allowEmpty
                onChange={(roomId) =>
                  setDraft((current) => ({ ...current, roomId }))
                }
              />
            </div>
            {choice(
              'status',
              t('common:status'),
              t('contracts:allStatuses'),
              depositStatusValues.map((value) => ({
                value,
                label: depositStatusLabel(value, t),
              })),
            )}
            {choice(
              'method',
              t('contracts:depositMethod'),
              t('contracts:allMethods'),
              depositMethodValues.map((value) => ({
                value,
                label: depositMethodLabel(value, t),
              })),
            )}
            <div className="min-w-0">
              <DatePicker
                label={t('contracts:collectedFrom')}
                name="collectedFrom"
                value={draft.collectedFrom}
                timeZone="Asia/Ho_Chi_Minh"
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, collectedFrom: value }))
                }
              />
            </div>
            <div className="min-w-0">
              <DatePicker
                label={t('contracts:collectedTo')}
                name="collectedTo"
                value={draft.collectedTo}
                timeZone="Asia/Ho_Chi_Minh"
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, collectedTo: value }))
                }
              />
            </div>
            <div className="flex min-w-0 flex-wrap gap-toolbar sm:col-span-2 lg:col-span-1">
              <Button type="submit" className="min-h-11">
                {t('common:search')}
              </Button>
              {filtered && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const blank = draftFrom(new URLSearchParams());
                    setDraft(blank);
                    apply(blank);
                  }}
                >
                  {t('contracts:clearFilters')}
                </Button>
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
                    ? t('contracts:noMatchingDeposits')
                    : t('contracts:noDepositsYet')
              }
              description={
                filtered
                  ? t('contracts:tryOtherFiltersOrClearThem')
                  : t('contracts:noDepositsAtThisPropertyYet')
              }
              action={
                page > 1 ? (
                  <Button onClick={() => setPage(1)}>
                    {t('common:goToFirstPage')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('contracts:depositList')}
              data={items}
              columns={columns}
              getRowId={(deposit) => deposit.id}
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
      </PageContent>
    </PageShell>
  );
};
