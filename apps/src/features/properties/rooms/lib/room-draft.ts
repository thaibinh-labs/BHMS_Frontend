import type { RoomRead } from '@/features/properties/api/room-contracts';

export const roomDraftValues = (
  initialLocation: { buildingId?: string; floorId?: string } | undefined,
  item?: RoomRead,
) => ({
  locationMode: (item ? item.buildingId : initialLocation?.buildingId)
    ? ('building' as const)
    : ('independent' as const),
  code: item?.code ?? '',
  typeLabel: item?.typeLabel ?? '',
  area: item?.area ?? '',
  currentRentalAmount: item?.currentRentalAmount ?? '',
  capacity: item?.capacity.toString() ?? '',
  buildingId: item ? item.buildingId ?? '' : initialLocation?.buildingId ?? '',
  floorId: item ? item.floorId ?? '' : initialLocation?.floorId ?? '',
  status:
    item?.status === 'inactive'
      ? ('inactive' as const)
      : ('available' as const),
});
