import { useQuery } from '@tanstack/react-query';

import { SearchableSelect } from '@/components/ui/searchable-select';
import { listRooms, type RoomRead } from '@/features/properties/room-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { contractKeys } from '../api/contract-keys';
import { roomStatusLabel } from '../lib/contract-labels';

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
