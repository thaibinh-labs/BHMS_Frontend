import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TablePrimaryLink,
  type DataTableColumn,
} from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryList } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  SELECT_EMPTY_VALUE,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { metersApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  meterStatusValues,
  utilityValues,
  type MeterSummary,
} from '../api/meter-contracts';
import {
  meterStatusLabel,
  meterStatusTone,
  readingUnit,
  utilityLabel,
} from '../lib/billing-labels';
import { meterDetailHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { BillingViewTabs } from './billing-view-tabs';
import { CreateMeterDialog } from './meter-create-dialog';
import { RoomSelect } from './room-select';

const pageSize = 20;

/** Meter filters are not personal data, so all of them live in the URL. */
const filters = ['code', 'roomId', 'utility', 'status'] as const;
type Filter = (typeof filters)[number];
type Draft = Record<Filter, string>;

const draftFrom = (params: URLSearchParams): Draft =>
  Object.fromEntries(
    filters.map((name) => [name, params.get(name) ?? '']),
  ) as Draft;

/** The Meters of one Property with their latest reading, by code. */
export const MeterList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [params, setParams] = useSearchParams();
  const [creating, setCreating] = React.useState(false);
  const canManage = can('billing.manage');

  const page = Math.max(1, Number(params.get('page')) || 1);
  const applied = draftFrom(params);
  const [draft, setDraft] = React.useState(applied);
  const filtered = filters.some((name) => applied[name]);

  const query = useQuery({
    queryKey: billingKeys.meterSearch(actor, propertyId, {
      criteria: filters.map((name) => applied[name]).join('|'),
      page,
    }),
    queryFn: ({ signal }) =>
      metersApi.search(
        propertyId,
        {
          code: applied.code || undefined,
          roomId: applied.roomId || undefined,
          utility: (applied.utility || undefined) as
            | MeterSummary['utility']
            | undefined,
          status: (applied.status || undefined) as
            | MeterSummary['status']
            | undefined,
          page,
          pageSize,
        },
        signal,
      ),
    enabled: can('billing.read'),
  });

  const apply = (next: Draft) =>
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

  const columns: DataTableColumn<MeterSummary>[] = [
    {
      id: 'code',
      header: t('billing:meterCode'),
      cell: (meter) => (
        <div className="min-w-0">
          <TablePrimaryLink href={meterDetailHref(propertyId, meter.id)}>
            <span className="break-words font-medium">{meter.code}</span>
          </TablePrimaryLink>
          {meter.serial && (
            <p className="text-metadata text-muted-foreground">
              {t('billing:serialIs', { serial: meter.serial })}
            </p>
          )}
        </div>
      ),
    },
    {
      id: 'room',
      header: t('billing:room'),
      cell: (meter) => meter.roomCode,
    },
    {
      id: 'utility',
      header: t('billing:utility'),
      cell: (meter) => utilityLabel(meter.utility, t),
    },
    {
      id: 'latest',
      header: t('billing:latestReading'),
      cell: (meter) =>
        meter.latestReadingValue === null ? (
          '—'
        ) : (
          <div>
            <span className="tabular-nums">
              {format.reading(meter.latestReadingValue)}{' '}
              {readingUnit(meter.utility)}
            </span>
            {meter.latestReadingDate && (
              <p className="text-metadata text-muted-foreground">
                {format.date(meter.latestReadingDate)}
              </p>
            )}
          </div>
        ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (meter) => (
        <StatusBadge
          label={meterStatusLabel(meter.status, t)}
          tone={meterStatusTone(meter.status)}
        />
      ),
    },
  ];

  const choice = (
    name: 'utility' | 'status',
    label: string,
    options: readonly { value: string; label: string }[],
  ) => (
    <label className="grid min-w-0 gap-2 text-body font-medium">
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
          <SelectItem value={SELECT_EMPTY_VALUE}>{t('billing:all')}</SelectItem>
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
      title={t('billing:meters')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:meters') },
      ]}
      actions={
        canManage
          ? [
              {
                id: 'create-meter',
                kind: 'command' as const,
                label: t('billing:addMeter'),
                shortLabel: t('billing:addMeter'),
                icon: <Plus aria-hidden="true" />,
                priority: 'primary' as const,
                onSelect: () => setCreating(true),
              },
            ]
          : []
      }
    >
      <BillingViewTabs propertyId={propertyId} view="meters" />
      <PageContent
        toolbar={
          <form
            role="search"
            aria-label={t('billing:searchMeters')}
            className="grid min-w-0 items-start gap-form sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft);
            }}
          >
            <label className="grid min-w-0 gap-2 text-body font-medium">
              {t('billing:meterCode')}
              <Input
                className="min-h-11"
                maxLength={32}
                value={draft.code}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    code: event.target.value,
                  }))
                }
              />
            </label>
            <div className="min-w-0">
              <RoomSelect
                propertyId={propertyId}
                label={t('billing:room')}
                value={draft.roomId}
                allowEmpty
                onChange={(roomId) =>
                  setDraft((current) => ({ ...current, roomId }))
                }
              />
            </div>
            {choice(
              'utility',
              t('billing:utility'),
              utilityValues.map((value) => ({
                value,
                label: utilityLabel(value, t),
              })),
            )}
            {choice(
              'status',
              t('common:status'),
              meterStatusValues.map((value) => ({
                value,
                label: meterStatusLabel(value, t),
              })),
            )}
            <div className="flex min-w-0 flex-wrap gap-toolbar lg:col-span-4">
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
                  {t('billing:clearFilters')}
                </Button>
              )}
            </div>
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
                    ? t('billing:noMatchingMeters')
                    : t('billing:noMetersYet')
              }
              description={
                filtered
                  ? t('billing:tryOtherFilters')
                  : t('billing:noMetersYetHelp')
              }
              action={
                page > 1 ? (
                  <Button onClick={() => setPage(1)}>
                    {t('common:goToFirstPage')}
                  </Button>
                ) : !filtered && canManage ? (
                  <Button onClick={() => setCreating(true)}>
                    {t('billing:addMeter')}
                  </Button>
                ) : undefined
              }
            />
          }
        >
          {(items, data) => (
            <DataTable
              label={t('billing:meterList')}
              data={items}
              columns={columns}
              getRowId={(meter) => meter.id}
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
      {creating && (
        <CreateMeterDialog
          propertyId={propertyId}
          close={() => setCreating(false)}
        />
      )}
    </PageShell>
  );
};
