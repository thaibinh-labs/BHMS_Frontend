import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Lock, PencilLine } from 'lucide-react';
import * as React from 'react';

import { StatusBadge, SummaryCard } from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { businessToday } from '@/lib/business-date';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import type { ContractCharges } from '../api/charge-contracts';
import { chargesApi } from '../api/charges';
import { periodsApi } from '../api/periods';
import { servicesApi } from '../api/services';
import {
  daysBetween,
  monthEnd,
  monthLabel,
  nextDay,
  periodStatusLabel,
  periodStatusTone,
} from '../lib/billing-labels';
import { billingHref } from '../lib/billing-links';
import { figureRows } from '../lib/month-figures';
import { useBillingFormat } from '../lib/use-billing-format';

import { FinalizeContractDialog, FinalizePeriodDialog } from './charge-dialogs';
import { FiguresDialog } from './figures-dialog';
import { CreateMeterDialog } from './meter-create-dialog';
import { MonthFigures } from './month-figures';

type Dialog =
  | { kind: 'figures'; key: string }
  | { kind: 'meter'; room: { id: string; code: string } }
  | { kind: 'finalize-contract'; contract: ContractCharges }
  | { kind: 'finalize-period' };

/**
 * One billing period on one page: a row per Contract with its figures, charges and what is
 * left, and the finalization. What is left and the finalize reason come from the same reads,
 * so the counts and the disabled action never disagree. The server still decides.
 */
export const PeriodDetail = ({
  propertyId,
  periodId,
}: {
  propertyId: string;
  periodId: string;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [dialog, setDialog] = React.useState<Dialog>();
  const canManage = can('billing.manage');

  const sheet = useQuery({
    queryKey: billingKeys.sheet(actor, propertyId, periodId),
    queryFn: ({ signal }) => periodsApi.sheet(propertyId, periodId, signal),
    enabled: can('billing.read'),
  });
  const charges = useQuery({
    queryKey: billingKeys.charges(actor, propertyId, periodId),
    queryFn: ({ signal }) => chargesApi.period(propertyId, periodId, signal),
    enabled: can('billing.read'),
  });
  const periods = useQuery({
    queryKey: billingKeys.periods(actor, propertyId, 1),
    queryFn: ({ signal }) => periodsApi.list(propertyId, 1, 12, signal),
    enabled: can('billing.read'),
  });
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });

  const period = sheet.data?.period;
  const title = period
    ? t('billing:periodOf', { month: monthLabel(period.code) })
    : t('billing:periodDetails');
  const missing = sheet.data?.missingCount ?? 0;
  // Missing readings come from the sheet, so the charges count the rest.
  const otherBlockers =
    charges.data?.contracts
      .flatMap((contract) => contract.blockers)
      .filter((blocker) => blocker.code !== 'missing_reading').length ?? 0;
  const earlierOpen = period
    ? periods.data?.items
        .filter(
          (other) =>
            other.status === 'open' && other.startDate < period.startDate,
        )
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]
    : undefined;

  const finalizeReason =
    !period || !charges.data
      ? t('billing:waitForTheList')
      : earlierOpen
        ? t('billing:finalizeEarlierFirst', {
            month: monthLabel(earlierOpen.code),
          })
        : missing > 0
          ? t('billing:readingsMissing', { count: missing })
          : otherBlockers > 0
            ? t('billing:blockerCount', { count: otherBlockers })
            : businessToday() <= period.endDate
              ? t('billing:finalizeFrom', {
                  date: format.date(nextDay(period.endDate)),
                })
              : undefined;

  const rows = sheet.data
    ? figureRows(sheet.data, charges.data, services.data)
    : [];
  const row =
    dialog?.kind === 'figures'
      ? rows.find((item) => item.key === dialog.key)
      : undefined;
  const rowIndex = row ? rows.indexOf(row) : -1;
  // The next row after this one that still misses a figure, for "save and next".
  const nextRow = [
    ...rows.slice(rowIndex + 1),
    ...rows.slice(0, rowIndex),
  ].find((item) => item.left > 0);
  const close = () => setDialog(undefined);
  const today = businessToday();
  // The reading window in plain words: when it opens, the days left counting today, or that it ended.
  const daysLeft = period ? daysBetween(today, period.readingWindowEnd) + 1 : 0;
  const windowNote = !period
    ? undefined
    : today < period.readingWindowStart
      ? t('billing:windowOpensOn', {
          date: format.date(period.readingWindowStart),
        })
      : daysLeft > 0
        ? t('billing:daysLeft', { count: daysLeft })
        : t('billing:windowEnded');
  const lastDay =
    period !== undefined &&
    today >= period.readingWindowStart &&
    daysLeft === 1;
  // A whole-month period is already named by its title, so only a partial one shows its dates.
  const partialMonth =
    period !== undefined &&
    (!period.startDate.endsWith('-01') ||
      period.endDate !== monthEnd(period.startDate));
  const figure = 'text-page-title tabular-nums';

  return (
    <PageShell
      title={title}
      headingPresentation="compact"
      headingAccessory={
        period && (
          <StatusBadge
            label={periodStatusLabel(period.status, t)}
            tone={periodStatusTone(period.status)}
          />
        )
      }
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:periods'), href: billingHref(propertyId) },
        { label: title },
      ]}
      actions={[
        backToListAction(billingHref(propertyId), t),
        ...(period && canManage && period.status === 'open'
          ? [
              {
                id: 'finalize',
                kind: 'command' as const,
                label: t('billing:finalizePeriod'),
                shortLabel: t('billing:finalizePeriod'),
                icon: <Lock aria-hidden="true" />,
                priority: 'primary' as const,
                disabledReason: finalizeReason,
                onSelect: () => setDialog({ kind: 'finalize-period' }),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={sheet.isPending}
        error={sheet.error}
        retry={() => void sheet.refetch()}
      />
      {sheet.data && period && (
        <div className="space-y-section">
          <dl className="flex flex-wrap gap-x-section gap-y-2 text-body">
            {partialMonth && (
              <div className="flex items-center gap-2">
                <CalendarDays
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                <dt className="text-muted-foreground">
                  {t('billing:periodDates')}
                </dt>
                <dd>{format.range(period.startDate, period.endDate)}</dd>
              </div>
            )}
            <div className="flex items-center gap-2">
              <PencilLine
                aria-hidden="true"
                className="size-4 text-muted-foreground"
              />
              <dt className="text-muted-foreground">
                {t('billing:readingDays')}
              </dt>
              <dd>
                {format.range(
                  period.readingWindowStart,
                  period.readingWindowEnd,
                )}
                {period.status === 'open' && windowNote && (
                  <span
                    className={
                      lastDay
                        ? 'font-medium text-warning'
                        : 'text-muted-foreground'
                    }
                  >
                    {' · '}
                    {windowNote}
                  </span>
                )}
              </dd>
            </div>
          </dl>
          {charges.data && (
            <div className="grid gap-form sm:grid-cols-3">
              <SummaryCard title={t('billing:totalCharges')}>
                <p className={figure}>
                  {formatRent(charges.data.total, language)}
                </p>
              </SummaryCard>
              <SummaryCard
                title={t('billing:readingsLeft')}
                tone={missing > 0 ? 'warning' : 'success'}
              >
                <p className={figure}>{missing}</p>
              </SummaryCard>
              <SummaryCard title={t('billing:contractsFinalized')}>
                <p className={figure}>
                  {
                    charges.data.contracts.filter(
                      (contract) => contract.finalized,
                    ).length
                  }
                  <span className="text-body text-muted-foreground">
                    {' / '}
                    {charges.data.contracts.length}
                  </span>
                </p>
              </SummaryCard>
            </div>
          )}
          <QueryState
            pending={charges.isPending}
            error={charges.error}
            retry={() => void charges.refetch()}
          />
          <MonthFigures
            propertyId={propertyId}
            period={period}
            rows={rows}
            canWrite={canManage}
            openRow={(key) => setDialog({ kind: 'figures', key })}
          />
        </div>
      )}
      {period && row && (
        <FiguresDialog
          key={row.key}
          propertyId={propertyId}
          period={period}
          row={row}
          canWrite={canManage}
          next={
            nextRow
              ? () => setDialog({ kind: 'figures', key: nextRow.key })
              : undefined
          }
          addMeter={() =>
            setDialog({
              kind: 'meter',
              room: { id: row.roomId, code: row.roomCode },
            })
          }
          finalizeContract={(contract) =>
            setDialog({ kind: 'finalize-contract', contract })
          }
          close={close}
        />
      )}
      {dialog?.kind === 'meter' && (
        <CreateMeterDialog
          propertyId={propertyId}
          room={dialog.room}
          close={close}
        />
      )}
      {period && dialog?.kind === 'finalize-contract' && (
        <FinalizeContractDialog
          propertyId={propertyId}
          period={period}
          contract={dialog.contract}
          close={close}
        />
      )}
      {period && charges.data && dialog?.kind === 'finalize-period' && (
        <FinalizePeriodDialog
          propertyId={propertyId}
          period={period}
          charges={charges.data}
          close={close}
          reload={() => {
            void sheet.refetch();
            void charges.refetch();
          }}
        />
      )}
    </PageShell>
  );
};
