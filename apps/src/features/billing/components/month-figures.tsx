import { useQuery } from '@tanstack/react-query';
import { Eye, Pencil } from 'lucide-react';
import * as React from 'react';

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
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { servicesApi } from '../api/billing';
import { billingKeys } from '../api/billing-keys';
import type { Utility } from '../api/meter-contracts';
import type { Period } from '../api/period-contracts';
import { readingUnit } from '../lib/billing-labels';
import { quantityServices, type RoomFigures } from '../lib/month-figures';
import { useBillingFormat } from '../lib/use-billing-format';

/**
 * The month's figures with one row per Room, every figure in view: the electricity and water
 * readings and one column per quantity service. Figures are entered and corrected in the
 * Room's dialog, so the page itself saves nothing.
 */
export const MonthFigures = ({
  propertyId,
  period,
  rooms,
  canWrite,
  openRoom,
}: {
  propertyId: string;
  period: Period;
  rooms: readonly RoomFigures[];
  canWrite: boolean;
  openRoom: (roomId: string) => void;
}) => {
  const t = useTranslate();
  const format = useBillingFormat();
  const { actor } = useSession();
  const [search, setSearch] = React.useState('');
  const [missingOnly, setMissingOnly] = React.useState(false);
  const services = useQuery({
    queryKey: billingKeys.services(actor, propertyId),
    queryFn: ({ signal }) => servicesApi.list(propertyId, signal),
  });
  const writable = canWrite && period.status === 'open';

  const shown = rooms.filter(
    (room) =>
      (!missingOnly || room.missingReadings + room.missingQuantities > 0) &&
      (!search.trim() ||
        room.roomCode.toLowerCase().includes(search.trim().toLowerCase())),
  );
  const readingsLeft = rooms.reduce(
    (sum, room) => sum + room.missingReadings,
    0,
  );
  const quantitiesLeft = rooms.reduce(
    (sum, room) => sum + room.missingQuantities,
    0,
  );

  const meterCell = (room: RoomFigures, utility: Utility) => {
    const row = room.meters.find((meter) => meter.utility === utility);
    if (!row) return <span className="text-muted-foreground">—</span>;
    if (row.value === null)
      return row.required ? (
        <StatusBadge label={t('billing:missing')} tone="warning" />
      ) : (
        <span className="text-muted-foreground">—</span>
      );

    return (
      <span className="whitespace-nowrap tabular-nums">
        {format.reading(row.value)} {readingUnit(utility)}
        {row.consumption !== null && (
          <span className="text-muted-foreground">
            {' '}
            (+{format.reading(row.consumption)})
          </span>
        )}
      </span>
    );
  };

  const columns: DataTableColumn<RoomFigures>[] = [
    {
      id: 'room',
      header: t('billing:room'),
      className: 'whitespace-nowrap',
      cell: (room) => (
        <span>
          <span className="font-medium">{room.roomCode}</span>
          {room.contractCodes.length > 0 && (
            <span className="text-metadata text-muted-foreground">
              {' · '}
              {room.contractCodes.length === 1
                ? room.contractCodes[0]
                : t('billing:contractCount', {
                    count: room.contractCodes.length,
                  })}
            </span>
          )}
        </span>
      ),
    },
    {
      id: 'electricity',
      header: t('billing:electricity'),
      className: 'whitespace-nowrap',
      cell: (room) => meterCell(room, 'electricity'),
    },
    {
      id: 'water',
      header: t('billing:water'),
      className: 'whitespace-nowrap',
      cell: (room) => meterCell(room, 'water'),
    },
    ...quantityServices(rooms).map(
      ({ serviceId, serviceCode }): DataTableColumn<RoomFigures> => ({
        id: serviceId,
        header:
          services.data?.find((service) => service.id === serviceId)?.name ??
          serviceCode,
        className: 'whitespace-nowrap',
        cell: (room) => {
          const rows = room.quantities.filter(
            (row) => row.line.serviceId === serviceId,
          );
          if (!rows.length)
            return <span className="text-muted-foreground">—</span>;
          if (rows.some((row) => !row.usage && !row.contract.finalized))
            return (
              <StatusBadge label={t('billing:notEntered')} tone="warning" />
            );

          return (
            <span className="tabular-nums">
              {rows
                .map((row) =>
                  row.usage ? format.reading(row.usage.quantity) : '—',
                )
                .join(' · ')}
            </span>
          );
        },
      }),
    ),
    {
      id: 'status',
      header: t('common:status'),
      className: 'whitespace-nowrap',
      cell: (room) => {
        const left = room.missingReadings + room.missingQuantities;

        return room.finalized ? (
          <StatusBadge label={t('billing:final')} />
        ) : left > 0 ? (
          <StatusBadge
            label={t('billing:missingItems', { count: left })}
            tone="warning"
          />
        ) : (
          <StatusBadge label={t('billing:complete')} tone="success" />
        );
      },
    },
  ];

  return (
    <div className="space-y-form">
      <div className="grid min-w-0 items-end gap-form sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid min-w-0 gap-2 text-body font-medium">
          {t('billing:roomCodeFilter')}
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
          {t('billing:missingRoomsOnly')}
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
      {rooms.length === 0 ? (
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
          getRowId={(room) => room.roomId}
          rowActions={(room) => (
            <TableActionButton
              icon={writable && !room.finalized ? Pencil : Eye}
              label={
                writable && !room.finalized
                  ? t('billing:enterFiguresOf', { room: room.roomCode })
                  : t('billing:viewFiguresOf', { room: room.roomCode })
              }
              tooltip={
                writable && !room.finalized
                  ? t('billing:enterFigures')
                  : t('billing:viewFigures')
              }
              onClick={() => openRoom(room.roomId)}
            />
          )}
        />
      )}
    </div>
  );
};
