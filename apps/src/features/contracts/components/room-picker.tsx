import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import {
  StatusBadge,
  type DataTableColumn,
  StatusTone,
} from '@/components/data-display';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { listRooms, type RoomRead } from '@/features/properties/room-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { contractKeys } from '../api/contract-keys';
import { useRoomContracts } from '../hooks/use-room-contracts';
import { roomStatusLabel } from '../lib/contract-labels';
import { useContractFormat } from '../lib/use-contract-format';

import { RecordPickerDialog } from './record-picker-dialog';

const pageSize = 100;

/**
 * Rooms of one Property. A draft does not hold a Room, so any Room that is not
 * inactive can be chosen; its status shows in the label instead of hiding it.
 */
export const RoomPicker = ({
  propertyId,
  value,
  onChange,
  label,
  error,
  disabled,
  includeInactive = false,
  allowEmpty = false,
  hint,
  id,
}: {
  propertyId: string;
  value: string;
  onChange: (roomId: string, room?: RoomRead) => void;
  label: string;
  error?: string;
  disabled?: boolean;
  includeInactive?: boolean;
  allowEmpty?: boolean;
  hint?: string;
  id?: string;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: contractKeys.roomOptions(actor, propertyId, ''),
    queryFn: ({ signal }) => listRooms(propertyId, { pageSize }, signal),
  });

  const rooms = query.data?.items ?? [];
  const options = [
    ...(allowEmpty ? [{ value: '', label: t('contracts:allRooms') }] : []),
    ...rooms
      .filter((room) => includeInactive || room.status !== 'inactive')
      .map((room) => ({
        value: room.id,
        label:
          room.status === 'available'
            ? `${room.code} · ${room.typeLabel}`
            : `${room.code} · ${room.typeLabel} · ${roomStatusLabel(room.status, t)}`,
        keywords: [room.code, room.typeLabel],
      })),
  ];
  if (value && !options.some((option) => option.value === value))
    options.push({
      value,
      label: t('contracts:selectedRoomNotLoaded'),
      keywords: [],
    });

  const truncated = (query.data?.totalCount ?? 0) > pageSize;

  return (
    <SearchableSelect
      id={id}
      mode="single"
      label={label}
      value={value || null}
      options={options}
      placeholder={t('contracts:selectARoom')}
      helperText={truncated ? t('contracts:onlyTheFirstRoomsAreListed') : hint}
      error={error}
      disabled={disabled}
      loading={query.isPending}
      loadError={
        query.isError ? t('contracts:roomsCouldNotBeLoaded') : undefined
      }
      onRetry={() => void query.refetch()}
      onValueChange={(next) =>
        onChange(
          next ?? '',
          rooms.find((room) => room.id === next),
        )
      }
    />
  );
};

/**
 * What the chosen Room already carries: a Contract in force and other drafts. A draft does
 * not hold the Room, so none of this blocks the choice; it says when the new Contract can
 * be signed and warns when the start date is before the running Contract ends.
 */
export const RoomContractsNote = ({
  propertyId,
  roomId,
  startDate,
  exceptContractId,
}: {
  propertyId: string;
  roomId: string;
  startDate: string;
  exceptContractId?: string;
}) => {
  const t = useTranslate();
  const format = useContractFormat();
  const { items } = useRoomContracts(propertyId, roomId || undefined);
  const others = items.filter((item) => item.id !== exceptContractId);
  const running = others.find((item) => item.status === 'active');
  const unfinished = others.filter(
    (item) => item.status === 'draft' || item.status === 'pending_signature',
  );
  if (!running && unfinished.length === 0) return null;

  const overlaps =
    running?.plannedEndDate && startDate && startDate <= running.plannedEndDate;

  return (
    <div className="space-y-2">
      {running && (
        <Alert variant="default">
          <AlertDescription>
            {t('contracts:roomRunningContract', {
              v0: running.code,
              v1: running.plannedEndDate
                ? t('contracts:untilValue', {
                    v0: format.date(running.plannedEndDate),
                  })
                : '',
            })}
          </AlertDescription>
        </Alert>
      )}
      {running && overlaps && (
        <Alert variant="warning">
          <AlertDescription>
            {t('contracts:startsBeforeRunningEnds', {
              v0: running.code,
              v1: format.date(running.plannedEndDate ?? ''),
            })}
          </AlertDescription>
        </Alert>
      )}
      {unfinished.length > 0 && (
        <p className="text-metadata text-muted-foreground">
          {t('contracts:otherUnfinishedContracts', { v0: unfinished.length })}
        </p>
      )}
    </div>
  );
};

/** What the form and the summary keep of the chosen Room. */
export type RoomChoice = {
  id: string;
  code: string;
  typeLabel: string | null;
  capacity: number;
};

export const choiceOfRoom = (room: RoomRead): RoomChoice => ({
  id: room.id,
  code: room.code,
  typeLabel: room.typeLabel,
  capacity: room.capacity,
});

const roomTone: Record<RoomRead['status'], StatusTone> = {
  available: 'success',
  pending_move_in: 'warning',
  occupied: 'information',
  inactive: 'secondary',
};

/** Rooms of one Property in a table: search by code, filter by status, ten at a time. */
export const RoomPickerDialog = ({
  propertyId,
  onPick,
  close,
}: {
  propertyId: string;
  onPick: (room: RoomRead) => void;
  close: () => void;
}) => {
  const t = useTranslate();
  const format = useContractFormat();

  const columns: DataTableColumn<RoomRead>[] = [
    {
      id: 'room',
      header: t('contracts:room'),
      cell: (room) => <span className="font-medium">{room.code}</span>,
    },
    {
      id: 'type',
      header: t('contracts:typeColumn'),
      cell: (room) => room.typeLabel,
    },
    {
      id: 'capacity',
      header: t('contracts:capacityTitle'),
      cell: (room) => t('contracts:peopleValue', { v0: room.capacity }),
    },
    {
      id: 'rent',
      header: t('contracts:rentColumn'),
      cell: (room) => format.money(room.currentRentalAmount),
    },
    {
      id: 'status',
      header: t('contracts:statusColumn'),
      cell: (room) => (
        <StatusBadge
          label={roomStatusLabel(room.status, t)}
          tone={roomTone[room.status]}
        />
      ),
    },
  ];

  return (
    <RecordPickerDialog
      title={t('contracts:pickRoomTitle')}
      description={t('contracts:aDraftDoesNotHoldTheRoom')}
      searchLabel={t('contracts:searchByRoomCode')}
      filter={{
        label: t('contracts:statusColumn'),
        options: [
          { value: '', label: t('contracts:allStatuses') },
          { value: 'available', label: roomStatusLabel('available', t) },
          {
            value: 'pending_move_in',
            label: roomStatusLabel('pending_move_in', t),
          },
          { value: 'occupied', label: roomStatusLabel('occupied', t) },
        ],
      }}
      fetchPage={(query, signal) =>
        listRooms(
          propertyId,
          {
            search: query.search.trim() || undefined,
            status: (query.filter || undefined) as
              | RoomRead['status']
              | undefined,
            page: query.page,
            pageSize: query.pageSize,
          },
          signal,
        )
      }
      columns={columns}
      getId={(room) => room.id}
      rowLabel={(room) => room.code}
      pickable={(room) => room.status !== 'inactive'}
      onPick={onPick}
      close={close}
      emptyText={t('contracts:noMatchingRooms')}
    />
  );
};
