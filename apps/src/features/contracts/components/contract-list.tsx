import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TableDetailLink,
  TablePrimaryLink,
} from '@/components/data-display';
import { PageContent, PageShell, createPageAction } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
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
  contractSearchSchema,
  contractStatusValues,
  isEmptySearch,
  type ContractSearch,
  type ContractSummary,
} from '../api/contract-contracts';
import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';
import {
  contractStatusLabel,
  contractStatusTone,
} from '../lib/contract-labels';
import { contractCreateHref, contractDetailHref } from '../lib/contract-links';

import { ContractsViewTabs } from './contracts-view-tabs';
import { RoomPicker } from './room-picker';

const pageSize = 20;

// Opaque id per submitted holder name: the query key must not carry the name itself.
let submissions = 0;

/** The filters that live in the URL. The holder name is personal data and does not. */
const urlFilters = [
  'code',
  'roomId',
  'status',
  'startFrom',
  'startTo',
] as const;
type UrlFilter = (typeof urlFilters)[number];
type Draft = Record<UrlFilter, string>;

const draftFrom = (params: URLSearchParams): Draft =>
  Object.fromEntries(
    urlFilters.map((name) => [name, params.get(name) ?? '']),
  ) as Draft;

export const ContractList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const language = useLanguage();
  const { actor } = useSession();
  const context = usePropertyContext();
  const canManage = context.can('contract.manage');
  const [params, setParams] = useSearchParams();

  const page = Math.max(1, Number(params.get('page')) || 1);
  const applied = draftFrom(params);
  const [draft, setDraft] = React.useState(applied);
  // The holder name stays in memory only: never in the URL, the query string or the key.
  const [holderDraft, setHolderDraft] = React.useState('');
  const [holder, setHolder] = React.useState<{
    id: 'none' | number;
    name: string;
  }>({ id: 'none', name: '' });
  const [error, setError] = React.useState<string>();

  const parsed = contractSearchSchema.safeParse({
    ...applied,
    holderName: canManage ? holder.name : '',
    page,
    pageSize,
  });
  const criteria: ContractSearch | undefined = parsed.success
    ? parsed.data
    : undefined;

  const query = useQuery({
    queryKey: contractKeys.search(actor, propertyId, {
      criteria: urlFilters.map((name) => applied[name]).join('|'),
      holder: holder.id,
      page,
    }),
    queryFn: ({ signal }) =>
      contractsApi.search(propertyId, criteria as ContractSearch, signal),
    enabled: context.can('contract.read') && Boolean(criteria),
  });

  const apply = (next: Draft, name: string) => {
    const check = contractSearchSchema.safeParse({
      ...next,
      holderName: canManage ? name : '',
    });
    setError(
      check.success
        ? undefined
        : formatValidationIssue(check.error.issues[0], t),
    );
    if (!check.success) return;

    setHolder(
      name.trim()
        ? { id: (submissions += 1), name: name.trim() }
        : { id: 'none', name: '' },
    );
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        for (const key of urlFilters)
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

  const filtered =
    holder.id !== 'none' ||
    (criteria ? !isEmptySearch({ ...criteria, holderName: null }) : false);

  const money = (amount: string) => formatRent(amount, language);
  const date = (value: string) =>
    formatDateTime(`${value}T00:00:00Z`, language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });

  const columns = [
    {
      id: 'code',
      header: t('contracts:code'),
      cell: (contract: ContractSummary) => (
        <TablePrimaryLink href={contractDetailHref(propertyId, contract.id)}>
          <span className="break-words font-medium">{contract.code}</span>
        </TablePrimaryLink>
      ),
    },
    {
      id: 'room',
      header: t('contracts:room'),
      cell: (contract: ContractSummary) => contract.roomCode,
    },
    {
      id: 'holder',
      header: t('contracts:primaryContractHolder'),
      // Without contract.manage the name is null and only the phone is shown.
      cell: (contract: ContractSummary) =>
        [contract.holderName, contract.holderPhone]
          .filter(Boolean)
          .join(' · ') || (
          <span className="text-muted-foreground">
            {t('contracts:notProvided')}
          </span>
        ),
    },
    {
      id: 'startDate',
      header: t('contracts:startDate'),
      cell: (contract: ContractSummary) => date(contract.startDate),
    },
    {
      id: 'plannedEndDate',
      header: t('contracts:plannedEndDate'),
      cell: (contract: ContractSummary) =>
        contract.plannedEndDate ? date(contract.plannedEndDate) : '—',
    },
    {
      id: 'rent',
      header: t('contracts:rentAmount'),
      cell: (contract: ContractSummary) => (
        <span className="block text-right tabular-nums">
          {money(contract.rentAmount)}
        </span>
      ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (contract: ContractSummary) => (
        <StatusBadge
          label={contractStatusLabel(contract.status, t)}
          tone={contractStatusTone(contract.status)}
        />
      ),
    },
  ];

  const text = (name: 'code', label: string, maxLength: number) => (
    <label
      htmlFor={`contract-search-${name}`}
      className="grid min-w-0 gap-2 text-body font-medium"
    >
      {label}
      <Input
        className="min-h-11"
        id={`contract-search-${name}`}
        maxLength={maxLength}
        autoComplete="off"
        value={draft[name]}
        onChange={(event) =>
          setDraft((current) => ({ ...current, [name]: event.target.value }))
        }
      />
    </label>
  );

  return (
    <PageShell
      title={t('contracts:contracts')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('contracts:contracts') },
      ]}
      actions={
        canManage
          ? [
              createPageAction(
                {
                  id: 'create-contract',
                  label: t('contracts:createContract'),
                  to: contractCreateHref(propertyId),
                },
                t,
              ),
            ]
          : []
      }
    >
      <ContractsViewTabs propertyId={propertyId} view="contracts" />
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('contracts:searchContracts')}
            className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft, holderDraft);
            }}
          >
            {text('code', t('contracts:code'), 50)}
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
                    {t('contracts:allStatuses')}
                  </SelectItem>
                  {contractStatusValues.map((status) => (
                    <SelectItem key={status} value={status}>
                      {contractStatusLabel(status, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            <div className="min-w-0">
              <DatePicker
                label={t('contracts:startFrom')}
                name="startFrom"
                value={draft.startFrom}
                timeZone="Asia/Ho_Chi_Minh"
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, startFrom: value }))
                }
              />
            </div>
            <div className="min-w-0">
              <DatePicker
                label={t('contracts:startTo')}
                name="startTo"
                value={draft.startTo}
                timeZone="Asia/Ho_Chi_Minh"
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, startTo: value }))
                }
              />
            </div>
            {canManage && (
              <label
                htmlFor="contract-search-holder"
                className="grid min-w-0 gap-2 text-body font-medium"
              >
                {t('contracts:holderName')}
                <Input
                  className="min-h-11"
                  id="contract-search-holder"
                  maxLength={200}
                  autoComplete="off"
                  value={holderDraft}
                  onChange={(event) => setHolderDraft(event.target.value)}
                />
              </label>
            )}
            <div className="flex min-w-0 flex-wrap gap-toolbar sm:pt-7">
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
                    setHolderDraft('');
                    apply(blank, '');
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
                    ? t('contracts:noMatchingContracts')
                    : t('contracts:noContractsYet')
              }
              description={
                filtered
                  ? t('contracts:tryOtherFiltersOrClearThem')
                  : t('contracts:noContractsAtThisPropertyYet')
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
              label={t('contracts:contractList')}
              data={items}
              columns={columns}
              getRowId={(contract) => contract.id}
              pagination={{
                page,
                pageSize,
                totalRecords: data.totalCount,
                totalPages: Math.max(1, Math.ceil(data.totalCount / pageSize)),
              }}
              onPageChange={setPage}
              rowActions={(contract) => (
                <TableDetailLink
                  label={t('contracts:viewContractValue', {
                    v0: contract.code,
                  })}
                  to={contractDetailHref(propertyId, contract.id)}
                />
              )}
            />
          )}
        </QueryList>
      </PageContent>
    </PageShell>
  );
};
