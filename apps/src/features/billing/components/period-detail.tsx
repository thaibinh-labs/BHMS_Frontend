import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import * as React from 'react';
import { useSearchParams } from 'react-router';

import { StatusBadge } from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { businessToday } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { chargesApi, periodsApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import {
  monthLabel,
  nextDay,
  periodStatusLabel,
  periodStatusTone,
} from '../lib/billing-labels';
import { billingHref } from '../lib/billing-links';
import { missingQuantities, roomFigures } from '../lib/month-figures';
import { useBillingFormat } from '../lib/use-billing-format';

import { FinalizePeriodDialog } from './charge-dialogs';
import { ChargesTab } from './charges-tab';
import { MonthFigures } from './month-figures';
import { RoomFiguresDialog } from './room-figures-dialog';

type Tab = 'chi-so' | 'phi';

/**
 * One billing period in two working steps: the month's figures room by room (meter readings
 * and service quantities), then the charges and their finalization. The open tasks and the finalize reason come from the same reads, so the tab
 * numbers and the disabled action never disagree. The server still decides.
 */
export const PeriodDetail = ({
  propertyId,
  periodId,
}: {
  propertyId: string;
  periodId: string;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [params, setParams] = useSearchParams();
  const [finalizing, setFinalizing] = React.useState(false);
  const canManage = can('billing.manage');
  const tab: Tab = params.get('tab') === 'phi' ? 'phi' : 'chi-so';
  const [roomId, setRoomId] = React.useState<string>();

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

  const period = sheet.data?.period;
  const title = period
    ? t('billing:periodOf', { month: monthLabel(period.code) })
    : t('billing:periodDetails');
  const missing = sheet.data?.missingCount ?? 0;
  const quantitiesLeft = charges.data ? missingQuantities(charges.data) : 0;
  // Missing readings are counted on their own tab, so the charges tab counts the rest.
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

  const select = (next: string) =>
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        if (next === 'chi-so') copy.delete('tab');
        else copy.set('tab', next);

        return copy;
      },
      { replace: true },
    );

  const rooms = sheet.data ? roomFigures(sheet.data, charges.data) : [];
  const roomIndex = rooms.findIndex((room) => room.roomId === roomId);
  // The next Room after this one that still misses a figure, for "save and next".
  const nextRoom = [
    ...rooms.slice(roomIndex + 1),
    ...rooms.slice(0, roomIndex),
  ].find((room) => room.missingReadings + room.missingQuantities > 0);

  const count = (value: number) =>
    value > 0 ? (
      <Badge variant="warning">
        {value}
        <span className="sr-only"> {t('billing:tasksLeft')}</span>
      </Badge>
    ) : null;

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
                onSelect: () => setFinalizing(true),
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
            <div>
              <dt className="text-metadata text-muted-foreground">
                {t('billing:dates')}
              </dt>
              <dd>
                {format.date(period.startDate)} – {format.date(period.endDate)}
              </dd>
            </div>
            <div>
              <dt className="text-metadata text-muted-foreground">
                {t('billing:readingWindow')}
              </dt>
              <dd>
                {format.date(period.readingWindowStart)} –{' '}
                {format.date(period.readingWindowEnd)}
              </dd>
            </div>
          </dl>
          <Tabs value={tab} onValueChange={(next) => select(next)}>
            <TabsList aria-label={t('billing:periodSections')}>
              <TabsTrigger value="chi-so" className="gap-2">
                {t('billing:monthlyInput')}
                {count(missing + quantitiesLeft)}
              </TabsTrigger>
              <TabsTrigger value="phi" className="gap-2">
                {t('billing:chargesAndFinalize')}
                {count(otherBlockers)}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="chi-so">
              <MonthFigures
                propertyId={propertyId}
                period={period}
                rooms={rooms}
                canWrite={canManage}
                openRoom={setRoomId}
              />
            </TabsContent>
            <TabsContent value="phi">
              <QueryState
                pending={charges.isPending}
                error={charges.error}
                retry={() => void charges.refetch()}
              />
              {charges.data && (
                <ChargesTab
                  propertyId={propertyId}
                  period={period}
                  charges={charges.data}
                  canManage={canManage}
                  openRoom={setRoomId}
                />
              )}
            </TabsContent>
          </Tabs>
        </div>
      )}
      {period && roomIndex >= 0 && (
        <RoomFiguresDialog
          key={roomId}
          propertyId={propertyId}
          period={period}
          room={rooms[roomIndex]!}
          canWrite={canManage}
          next={nextRoom ? () => setRoomId(nextRoom.roomId) : undefined}
          close={() => setRoomId(undefined)}
        />
      )}
      {finalizing && period && charges.data && (
        <FinalizePeriodDialog
          propertyId={propertyId}
          period={period}
          charges={charges.data}
          close={() => setFinalizing(false)}
          reload={() => {
            void sheet.refetch();
            void charges.refetch();
          }}
        />
      )}
    </PageShell>
  );
};
