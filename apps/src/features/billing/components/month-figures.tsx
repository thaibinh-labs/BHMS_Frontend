import { useQuery } from '@tanstack/react-query';
import { Eye, Pencil } from 'lucide-react';
import * as React from 'react';
import { Link } from 'react-router';

import {
  DataTable,
  StatusBadge,
  TableActionButton,
  type DataTableColumn,
} from '@/components/data-display';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { businessToday } from '@/lib/business-date';
import { formatRent } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import type { Utility } from '../api/meter-contracts';
import type { Period } from '../api/period-contracts';
import { readingUnit } from '../lib/billing-labels';
import { serviceDetailHref } from '../lib/billing-links';
import {
  quantityServices,
  rowLabel,
  type FigureRow,
} from '../lib/month-figures';
import { useBillingFormat } from '../lib/use-billing-format';

/**
 * The month with one row per Contract and every figure in view: the electricity and water
 * readings, one column per quantity service, the charges and what is left. Figures are entered
 * and corrected in the row's dialog, so the page itself saves nothing.
 */
export const MonthFigures = ({
  propertyId,
  period,
  rows,
  canWrite,
  openRow,
}: {
  propertyId: string;
  period: Period;
  rows: readonly FigureRow[];
  canWrite: boolean;
  openRow: (key: string) => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const format = useBillingFormat();
  const { actor } = useSession();
  const [search, setSearch] = React.useState('');
  const [missingOnly, setMissingOnly] = React.useState(false);
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const nameOf = (serviceId: string, code: string) =>
    services.data?.find((service) => service.id === serviceId)?.name ?? code;
  const writable = canWrite && period.status === 'open';

  const term = search.trim().toLowerCase();
  const shown = rows.filter(
    (row) =>
      (!missingOnly || row.left > 0) &&
      (!term || rowLabel(row).toLowerCase().includes(term)),
  );
  const readingsLeft = rows.reduce((sum, row) => sum + row.missingReadings, 0);
  const quantitiesLeft = rows.reduce(
    (sum, row) => sum + row.missingQuantities,
    0,
  );
  // A missing price stops every Contract using it, so it is told once per service.
  const unpriced = new Map(
    rows.flatMap((row) =>
      (row.contract?.blockers ?? [])
        .filter((blocker) => blocker.code === 'no_version')
        .map((blocker) => [blocker.serviceId, blocker.serviceCode] as const),
    ),
  );

  const muted = <span className="text-muted-foreground">—</span>;

  const meterCell = (row: FigureRow, utility: Utility) => {
    const figure = row.meters.find((meter) => meter.utility === utility);
    if (!figure) return muted;
    if (figure.kind === 'no_meter')
      return <StatusBadge label={t('billing:noMetersYet')} tone="warning" />;
    const [value, used] =
      figure.kind === 'closed'
        ? [figure.value, figure.units]
        : [figure.row.value, figure.row.consumption];
    if (value === null)
      return figure.kind === 'reading' && figure.row.required ? (
        <StatusBadge label={t('billing:missing')} tone="warning" />
      ) : (
        muted
      );

    return (
      <span className="tabular-nums">
        {format.reading(value)} {readingUnit(utility)}
        {used !== null && (
          <span className="text-muted-foreground">
            {' '}
            (+{format.reading(used)})
          </span>
        )}
      </span>
    );
  };

  const columns: DataTableColumn<FigureRow>[] = [
    {
      id: 'contract',
      header: t('billing:roomAndContract'),
      className: 'whitespace-nowrap',
      cell: (row) => (
        <span>
          <span className="font-medium">{rowLabel(row)}</span>
          {(!row.contract || row.contract.actualEndDate) && (
            <span className="block text-metadata text-muted-foreground">
              {row.contract?.actualEndDate
                ? t('billing:endedOn', {
                    date: format.date(row.contract.actualEndDate),
                  })
                : t('billing:noContractAtEnd')}
            </span>
          )}
        </span>
      ),
    },
    {
      id: 'electricity',
      header: t('billing:electricity'),
      className: 'whitespace-nowrap',
      cell: (row) => meterCell(row, 'electricity'),
    },
    {
      id: 'water',
      header: t('billing:water'),
      className: 'whitespace-nowrap',
      cell: (row) => meterCell(row, 'water'),
    },
    ...quantityServices(rows).map(
      ({ serviceId, serviceCode }): DataTableColumn<FigureRow> => ({
        id: serviceId,
        header: nameOf(serviceId, serviceCode),
        className: 'whitespace-nowrap',
        cell: (row) => {
          const quantity = row.quantities.find(
            (item) => item.line.serviceId === serviceId,
          );
          if (!quantity) return muted;
          if (quantity.usage)
            return (
              <span className="tabular-nums">
                {format.reading(quantity.usage.quantity)}
              </span>
            );

          return row.finalized ? (
            muted
          ) : (
            <StatusBadge label={t('billing:notEntered')} tone="warning" />
          );
        },
      }),
    ),
    {
      id: 'amount',
      header: t('billing:amount'),
      className: 'whitespace-nowrap text-right',
      cell: (row) =>
        row.contract ? (
          <span className="tabular-nums">
            {formatRent(row.contract.total, language)}
          </span>
        ) : (
          muted
        ),
    },
    {
      id: 'status',
      header: t('common:status'),
      className: 'whitespace-nowrap',
      cell: (row) =>
        row.finalized ? (
          <StatusBadge label={t('billing:final')} />
        ) : row.left > 0 ? (
          <StatusBadge
            label={t('billing:missingItems', { count: row.left })}
            tone="warning"
          />
        ) : (
          <StatusBadge label={t('billing:complete')} tone="success" />
        ),
    },
  ];

  return (
    <div className="space-y-form">
      {unpriced.size > 0 && (
        <Alert variant="warning">
          <AlertDescription>
            {t('billing:pricesMissing')}{' '}
            {[...unpriced].map(([serviceId, serviceCode], index) => (
              <React.Fragment key={serviceId}>
                {index > 0 && ', '}
                <Link
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  to={serviceDetailHref(propertyId, serviceId)}
                >
                  {nameOf(serviceId, serviceCode)}
                </Link>
              </React.Fragment>
            ))}
          </AlertDescription>
        </Alert>
      )}
      {period.status === 'open' &&
        businessToday() < period.readingWindowStart && (
          <Alert>
            <AlertDescription>
              {t('billing:readingWindowOpensOn', {
                date: format.date(period.readingWindowStart),
              })}
            </AlertDescription>
          </Alert>
        )}
      <div className="grid min-w-0 items-end gap-form sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid min-w-0 gap-2 text-body font-medium">
          {t('billing:rowFilter')}
          <Input
            className="min-h-11"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-body">
          <Checkbox
            checked={missingOnly}
            onCheckedChange={(checked) => setMissingOnly(checked === true)}
          />
          {t('billing:missingOnly')}
        </label>
        <p
          className="text-body text-muted-foreground lg:col-span-2 lg:text-right"
          aria-live="polite"
        >
          {readingsLeft + quantitiesLeft > 0
            ? t('billing:figuresLeft', {
                readings: readingsLeft,
                quantities: quantitiesLeft,
              })
            : t('billing:noFiguresLeft')}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="text-body text-muted-foreground">
          {t('billing:noRoomFigures')}
        </p>
      ) : shown.length === 0 ? (
        <p className="text-body text-muted-foreground">
          {t('billing:noRowsMatch')}
        </p>
      ) : (
        <DataTable
          label={t('billing:monthFiguresTable')}
          data={shown}
          columns={columns}
          getRowId={(row) => row.key}
          rowActions={(row) => {
            const editing = writable && !row.finalized;

            return (
              <TableActionButton
                icon={editing ? Pencil : Eye}
                label={t(
                  editing ? 'billing:enterFiguresOf' : 'billing:viewFiguresOf',
                  { room: rowLabel(row) },
                )}
                tooltip={t(
                  editing ? 'billing:enterFigures' : 'billing:viewFigures',
                )}
                onClick={() => openRow(row.key)}
              />
            );
          }}
        />
      )}
    </div>
  );
};
