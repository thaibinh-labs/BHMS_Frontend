import { useQuery } from '@tanstack/react-query';
import { Pause, Pencil, Play, Replace } from 'lucide-react';
import * as React from 'react';
import { Link, useNavigate } from 'react-router';

import {
  DataTable,
  StatusBadge,
  type DataTableColumn,
} from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Card } from '@/components/ui/card';
import { appHref } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { metersApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import type { MeterReading } from '../api/meter-contracts';
import {
  meterStatusLabel,
  meterStatusTone,
  readingContextLabel,
  readingUnit,
  utilityLabel,
} from '../lib/billing-labels';
import { meterDetailHref, metersHref } from '../lib/billing-links';
import { useBillingFormat } from '../lib/use-billing-format';

import { EditMeterDialog } from './meter-edit-dialog';
import { ReplaceMeterDialog } from './meter-replace-dialog';
import { MeterStatusDialog } from './meter-status-dialog';

type Dialog = 'edit' | 'replace' | 'status';

const Fact = ({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) => (
  <div className="min-w-0 space-y-1">
    <dt className="text-metadata text-muted-foreground">{term}</dt>
    <dd className="break-words text-body">{children}</dd>
  </div>
);

/**
 * One Meter: what it is, where it hangs, and every reading it took, oldest first. A
 * replaced Meter links to the one that took over, so the chain of indexes stays readable.
 */
export const MeterDetail = ({
  propertyId,
  meterId,
}: {
  propertyId: string;
  meterId: string;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const navigate = useNavigate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [dialog, setDialog] = React.useState<Dialog>();
  const canManage = can('billing.manage');

  const query = useQuery({
    queryKey: billingKeys.meter(actor, propertyId, meterId),
    queryFn: ({ signal }) => metersApi.detail(propertyId, meterId, signal),
    enabled: can('billing.read'),
  });
  const meter = query.data;
  const unit = meter ? readingUnit(meter.utility) : '';
  const latest = meter?.readings
    .filter((reading) => reading.status === 'official')
    .at(-1);

  const columns: DataTableColumn<MeterReading>[] = [
    {
      id: 'date',
      header: t('billing:readingDate'),
      cell: (reading) => format.date(reading.readingDate),
    },
    {
      id: 'context',
      header: t('billing:readingContext'),
      cell: (reading) => readingContextLabel(reading.context, t),
    },
    {
      id: 'value',
      header: t('billing:readingValue'),
      cell: (reading) => (
        <span
          className={
            reading.status === 'superseded'
              ? 'tabular-nums text-muted-foreground line-through'
              : 'tabular-nums'
          }
        >
          {format.reading(reading.value)} {unit}
        </span>
      ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (reading) =>
        reading.status === 'superseded' ? (
          <StatusBadge label={t('billing:readingSuperseded')} />
        ) : (
          <StatusBadge label={t('billing:readingOfficial')} tone="success" />
        ),
    },
    {
      id: 'recordedAt',
      header: t('billing:recordedAt'),
      cell: (reading) => (
        <span className="text-metadata text-muted-foreground">
          {format.instant(reading.recordedAt)}
        </span>
      ),
    },
  ];

  const title = meter?.code ?? t('billing:meterDetails');

  return (
    <PageShell
      title={title}
      headingPresentation="compact"
      headingAccessory={
        meter && (
          <StatusBadge
            label={meterStatusLabel(meter.status, t)}
            tone={meterStatusTone(meter.status)}
          />
        )
      }
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('billing:meters'), href: metersHref(propertyId) },
        { label: title },
      ]}
      actions={[
        backToListAction(metersHref(propertyId), t),
        ...(meter && canManage && meter.status !== 'replaced'
          ? [
              ...(meter.status === 'active'
                ? [
                    {
                      id: 'replace',
                      kind: 'command' as const,
                      label: t('billing:replaceMeter'),
                      shortLabel: t('billing:replaceMeter'),
                      icon: <Replace aria-hidden="true" />,
                      onSelect: () => setDialog('replace'),
                    },
                  ]
                : []),
              {
                id: 'edit',
                kind: 'command' as const,
                label: t('billing:editMeter'),
                shortLabel: t('billing:edit'),
                icon: <Pencil aria-hidden="true" />,
                onSelect: () => setDialog('edit'),
              },
              {
                id: 'status',
                kind: 'command' as const,
                label:
                  meter.status === 'active'
                    ? t('billing:stopMeter')
                    : t('billing:resumeMeter'),
                icon:
                  meter.status === 'active' ? (
                    <Pause aria-hidden="true" />
                  ) : (
                    <Play aria-hidden="true" />
                  ),
                tone:
                  meter.status === 'active'
                    ? ('destructive' as const)
                    : ('default' as const),
                placement: 'overflow' as const,
                onSelect: () => setDialog('status'),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
      {meter && (
        <div className="space-y-section">
          <Card className="p-4">
            <dl className="grid gap-form sm:grid-cols-2 lg:grid-cols-3">
              <Fact term={t('billing:room')}>
                <Link
                  className="text-primary underline-offset-4 hover:underline"
                  to={appHref('room', { propertyId, roomId: meter.roomId })}
                >
                  {meter.roomCode}
                </Link>
              </Fact>
              <Fact term={t('billing:utility')}>
                {utilityLabel(meter.utility, t)} ({unit})
              </Fact>
              <Fact term={t('billing:serial')}>{meter.serial ?? '—'}</Fact>
              <Fact term={t('billing:latestReading')}>
                {latest
                  ? `${format.reading(latest.value)} ${unit} · ${format.date(latest.readingDate)}`
                  : '—'}
              </Fact>
              {meter.replacesMeterId && (
                <Fact term={t('billing:replacesMeter')}>
                  <Link
                    className="text-primary underline-offset-4 hover:underline"
                    to={meterDetailHref(propertyId, meter.replacesMeterId)}
                  >
                    {t('billing:previousMeter')}
                  </Link>
                </Fact>
              )}
              {meter.replacedByMeterId && (
                <Fact term={t('billing:replacedBy')}>
                  <Link
                    className="text-primary underline-offset-4 hover:underline"
                    to={meterDetailHref(propertyId, meter.replacedByMeterId)}
                  >
                    {t('billing:nextMeter')}
                  </Link>
                </Fact>
              )}
              {meter.note && <Fact term={t('billing:note')}>{meter.note}</Fact>}
            </dl>
          </Card>
          <section className="space-y-form">
            <h2 className="text-section-title">
              {t('billing:readingHistory')}
            </h2>
            <DataTable
              label={t('billing:readingHistory')}
              data={meter.readings}
              columns={columns}
              getRowId={(reading) => reading.id}
            />
          </section>
        </div>
      )}
      {meter && dialog === 'edit' && (
        <EditMeterDialog
          propertyId={propertyId}
          meter={meter}
          close={() => setDialog(undefined)}
        />
      )}
      {meter && dialog === 'replace' && (
        <ReplaceMeterDialog
          propertyId={propertyId}
          meter={meter}
          latest={latest}
          close={() => setDialog(undefined)}
          replaced={(newMeterId) =>
            navigate(meterDetailHref(propertyId, newMeterId))
          }
        />
      )}
      {meter && dialog === 'status' && (
        <MeterStatusDialog
          propertyId={propertyId}
          meter={meter}
          close={() => setDialog(undefined)}
        />
      )}
    </PageShell>
  );
};
