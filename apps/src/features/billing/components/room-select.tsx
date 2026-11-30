import { useQuery } from '@tanstack/react-query';

import { SearchableSelect } from '@/components/ui/searchable-select';
import { listRooms } from '@/features/properties/room-reads';
import { useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import { billingKeys } from '../api/billing-keys';

const pageSize = 100;

/** The Rooms of one Property, searched by code. An inactive Room takes no Meter. */
export const RoomSelect = ({
  propertyId,
  value,
  onChange,
  label,
  error,
  allowEmpty = false,
}: {
  propertyId: string;
  value: string;
  onChange: (roomId: string, roomCode?: string) => void;
  label: string;
  error?: string;
  allowEmpty?: boolean;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: billingKeys.roomOptions(actor, propertyId),
    queryFn: ({ signal }) => listRooms(propertyId, { pageSize }, signal),
  });
  const rooms = query.data?.items ?? [];
  const options = [
    ...(allowEmpty ? [{ value: '', label: t('billing:allRooms') }] : []),
    ...rooms
      .filter((room) => allowEmpty || room.status !== 'inactive')
      .map((room) => ({
        value: room.id,
        label: `${room.code} · ${room.typeLabel}`,
        keywords: [room.code, room.typeLabel],
      })),
  ];

  return (
    <SearchableSelect
      mode="single"
      label={label}
      value={value || null}
      options={options}
      placeholder={
        allowEmpty ? t('billing:allRooms') : t('billing:selectARoom')
      }
      emptyText={rooms.length ? undefined : t('billing:noRoomsYet')}
      helperText={
        (query.data?.totalCount ?? 0) > pageSize
          ? t('billing:onlyTheFirstRoomsAreListed')
          : undefined
      }
      error={error}
      loading={query.isPending}
      loadError={query.isError ? t('billing:roomsCouldNotBeLoaded') : undefined}
      onRetry={() => void query.refetch()}
      onValueChange={(next) =>
        onChange(next ?? '', rooms.find((room) => room.id === next)?.code)
      }
    />
  );
};
