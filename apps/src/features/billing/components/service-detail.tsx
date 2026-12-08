import { useQuery } from '@tanstack/react-query';
import { Ban, CheckCircle2, Pencil, Plus, Star } from 'lucide-react';
import * as React from 'react';

import {
  DataTable,
  StatusBadge,
  TableActionButton,
  type DataTableColumn,
} from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState, QueryState } from '@/components/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FieldError } from '@/components/ui/form/field-error';
import { businessToday, monthLabel } from '@/lib/business-date';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';
import type {
  PolicySeries,
  PolicyVersion,
  Service,
} from '../api/service-contracts';
import { servicesApi } from '../api/services';
import { useBillingWriteCommand } from '../hooks/use-billing-command';
import {
  categoryLabel,
  methodLabel,
  monthOf,
  timingLabel,
  versionInEffect,
  versionStatusLabel,
  versionStatusTone,
} from '../lib/billing-labels';
import { servicesHref } from '../lib/billing-links';

import { CancelVersionDialog } from './service-cancel-version-dialog';
import { ServicePrice } from './service-price';
import { PublishDialog } from './service-publish-dialog';
import { RenameDialog } from './service-rename-dialog';
import { AddSeriesDialog } from './service-series-dialog';
import { VersionDialog } from './service-version-dialog';

type Dialog =
  | { kind: 'rename-service' }
  | { kind: 'add-series' }
  | { kind: 'rename-series'; series: PolicySeries }
  | { kind: 'add-version'; series: PolicySeries }
  | { kind: 'edit-version'; series: PolicySeries; version: PolicyVersion }
  | { kind: 'publish'; series: PolicySeries; version: PolicyVersion }
  | { kind: 'cancel'; version: PolicyVersion };

const SeriesSection = ({
  propertyId,
  service,
  series,
  canManage,
  open,
}: {
  propertyId: string;
  service: Service;
  series: PolicySeries;
  canManage: boolean;
  open: (dialog: Dialog) => void;
}) => {
  const t = useTranslate();
  const command = useBillingWriteCommand(propertyId);
  const inEffect = versionInEffect(series, monthOf(businessToday()));

  const columns: DataTableColumn<PolicyVersion>[] = [
    {
      id: 'startMonth',
      header: t('billing:fromMonth'),
      cell: (version) => (
        <span className="flex flex-wrap items-center gap-2">
          <span className="tabular-nums">{monthLabel(version.startMonth)}</span>
          {version.id === inEffect?.id && (
            <Badge variant="information">{t('billing:inEffect')}</Badge>
          )}
        </span>
      ),
    },
    {
      id: 'method',
      header: t('billing:calculationMethod'),
      cell: (version) => methodLabel(version.method, t),
    },
    {
      id: 'price',
      header: t('billing:price'),
      cell: (version) =>
        version.unitPrice ?? version.fixedAmount ? (
          <ServicePrice version={version} category={service.category} />
        ) : (
          '—'
        ),
    },
    {
      id: 'status',
      header: t('common:status'),
      cell: (version) => (
        <StatusBadge
          label={versionStatusLabel(version.status, t)}
          tone={versionStatusTone(version.status)}
        />
      ),
    },
    {
      id: 'note',
      header: t('billing:note'),
      cell: (version) => (
        <span className="break-words">{version.note ?? '—'}</span>
      ),
    },
  ];

  return (
    <Card className="space-y-form p-4">
      <div className="flex flex-wrap items-start justify-between gap-toolbar">
        <div className="min-w-0 space-y-1">
          <h2 className="break-words text-section-title">{series.name}</h2>
          <div className="flex flex-wrap gap-2">
            {series.isDefault && (
              <Badge variant="success">{t('billing:defaultSeries')}</Badge>
            )}
            <Badge variant="secondary">{timingLabel(series.timing, t)}</Badge>
          </div>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-toolbar">
            <Button
              variant="secondary"
              onClick={() => open({ kind: 'rename-series', series })}
            >
              <Pencil aria-hidden="true" className="size-4" />
              {t('billing:rename')}
            </Button>
            {!series.isDefault && (
              <Button
                variant="secondary"
                isLoading={command.busy}
                disabled={command.busy}
                onClick={() =>
                  void command.exec(() =>
                    servicesApi.makeDefault(
                      propertyId,
                      service.id,
                      series.id,
                      series.version,
                    ),
                  )
                }
              >
                <Star aria-hidden="true" className="size-4" />
                {t('billing:makeDefault')}
              </Button>
            )}
            <Button onClick={() => open({ kind: 'add-version', series })}>
              <Plus aria-hidden="true" className="size-4" />
              {t('billing:addPrice')}
            </Button>
          </div>
        )}
      </div>
      {command.error && (
        <FieldError message={command.error.detail ?? command.error.title} />
      )}
      {series.versions.length ? (
        <DataTable
          label={t('billing:pricesOfSeries', { series: series.name })}
          data={series.versions}
          columns={columns}
          getRowId={(version) => version.id}
          rowActions={
            canManage
              ? (version) =>
                  version.status === 'cancelled' ? null : (
                    <div className="flex justify-end">
                      {version.status === 'draft' && (
                        <TableActionButton
                          icon={CheckCircle2}
                          label={t('billing:applyPriceOf', {
                            month: monthLabel(version.startMonth),
                          })}
                          tooltip={t('billing:applyPrice')}
                          onClick={() =>
                            open({ kind: 'publish', series, version })
                          }
                        />
                      )}
                      <TableActionButton
                        icon={Pencil}
                        label={t('billing:editPriceOf', {
                          month: monthLabel(version.startMonth),
                        })}
                        tooltip={t('billing:editPrice')}
                        onClick={() =>
                          open({ kind: 'edit-version', series, version })
                        }
                      />
                      {version.status === 'active' && (
                        <TableActionButton
                          icon={Ban}
                          tone="destructive"
                          label={t('billing:cancelPriceOf', {
                            month: monthLabel(version.startMonth),
                          })}
                          tooltip={t('billing:cancelPrice')}
                          onClick={() => open({ kind: 'cancel', version })}
                        />
                      )}
                    </div>
                  )
              : undefined
          }
        />
      ) : (
        <EmptyState
          title={t('billing:noPriceYet')}
          description={t('billing:noPriceYetHelp')}
          action={
            canManage ? (
              <Button
                action="add"
                onClick={() => open({ kind: 'add-version', series })}
              >
                {t('billing:addPrice')}
              </Button>
            ) : undefined
          }
        />
      )}
    </Card>
  );
};

/**
 * One service with its price series, default first, and each series' prices from the
 * latest month. The list is the whole record, so every write refreshes it.
 */
export const ServiceDetail = ({
  propertyId,
  serviceId,
}: {
  propertyId: string;
  serviceId: string;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const { can } = usePropertyContext();
  const [dialog, setDialog] = React.useState<Dialog>();
  const canManage = can('billing.manage');

  const query = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
    enabled: can('billing.read'),
  });
  const service = query.data?.find((item) => item.id === serviceId);
  const close = () => setDialog(undefined);

  return (
    <PageShell
      title={service?.name ?? t('billing:serviceDetails')}
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        {
          label: t('billing:servicesAndPrices'),
          href: servicesHref(propertyId),
        },
        { label: service?.name ?? t('billing:serviceDetails') },
      ]}
      actions={[
        backToListAction(servicesHref(propertyId), t),
        ...(service && canManage
          ? [
              {
                id: 'rename-service',
                kind: 'command' as const,
                label: t('billing:renameService'),
                shortLabel: t('billing:rename'),
                icon: <Pencil aria-hidden="true" />,
                onSelect: () => setDialog({ kind: 'rename-service' }),
              },
              {
                id: 'add-series',
                kind: 'command' as const,
                label: t('billing:addPriceSeries'),
                shortLabel: t('billing:addPriceSeries'),
                icon: <Plus aria-hidden="true" />,
                onSelect: () => setDialog({ kind: 'add-series' }),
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
      {query.data && !service && (
        <EmptyState
          title={t('common:dataNotFound')}
          description={t('billing:theRecordIsInvalidOrOutsideThisProperty')}
        />
      )}
      {service && (
        <div className="space-y-section">
          <p className="text-metadata text-muted-foreground">
            {t('billing:serviceCodeIs', { code: service.code })} ·{' '}
            {categoryLabel(service.category, t)}
          </p>
          {service.series.map((series) => (
            <SeriesSection
              key={series.id}
              propertyId={propertyId}
              service={service}
              series={series}
              canManage={canManage}
              open={setDialog}
            />
          ))}
        </div>
      )}
      {service && dialog?.kind === 'rename-service' && (
        <RenameDialog
          propertyId={propertyId}
          title={t('billing:renameService')}
          current={service.name}
          version={service.version}
          save={(input) => servicesApi.rename(propertyId, service.id, input)}
          close={close}
        />
      )}
      {service && dialog?.kind === 'rename-series' && (
        <RenameDialog
          propertyId={propertyId}
          title={t('billing:renameSeries')}
          current={dialog.series.name}
          version={dialog.series.version}
          save={(input) =>
            servicesApi.renameSeries(
              propertyId,
              service.id,
              dialog.series.id,
              input,
            )
          }
          close={close}
        />
      )}
      {service && dialog?.kind === 'add-series' && (
        <AddSeriesDialog
          propertyId={propertyId}
          service={service}
          close={close}
        />
      )}
      {service &&
        (dialog?.kind === 'add-version' || dialog?.kind === 'edit-version') && (
          <VersionDialog
            propertyId={propertyId}
            service={service}
            series={dialog.series}
            version={
              dialog.kind === 'edit-version' ? dialog.version : undefined
            }
            close={close}
          />
        )}
      {service && dialog?.kind === 'publish' && (
        <PublishDialog
          propertyId={propertyId}
          service={service}
          series={dialog.series}
          version={dialog.version}
          close={close}
        />
      )}
      {service && dialog?.kind === 'cancel' && (
        <CancelVersionDialog
          propertyId={propertyId}
          service={service}
          version={dialog.version}
          close={close}
        />
      )}
    </PageShell>
  );
};
