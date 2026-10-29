import { roomListInputSchema } from '../api/room-contracts';

export type RoomListScope =
  | { kind: 'property'; propertyId: string }
  | { kind: 'building'; propertyId: string; buildingId: string }
  | { kind: 'floor'; propertyId: string; buildingId: string; floorId: string };

export const roomFilterKeys = {
  search: 'roomQ',
  status: 'roomStatus',
  page: 'roomPage',
  pageSize: 'roomPageSize',
  typeLabel: 'roomTypeLabel',
  availableOnly: 'roomAvailableOnly',
  buildingId: 'roomBuildingId',
  floorId: 'roomFloorId',
} as const;
export type RoomFilterKey = keyof typeof roomFilterKeys;

export const parseRoomListFilters = (search: string, scope: RoomListScope) => {
  const params = new URLSearchParams(search);
  const input: Record<string, unknown> = { page: 1, pageSize: 20 };
  let valid = true;
  for (const [key, owned] of Object.entries(roomFilterKeys)) {
    if (params.getAll(owned).length > 1) valid = false;
    if (params.has(owned)) input[key] = params.get(owned);
  }
  if (params.has('roomAvailableOnly')) {
    if (!['true', 'false'].includes(params.get('roomAvailableOnly')!))
      valid = false;
    input.availableOnly = params.get('roomAvailableOnly') === 'true';
  }
  if (scope.kind !== 'property') {
    if (input.buildingId !== undefined && input.buildingId !== scope.buildingId)
      valid = false;
    input.buildingId = scope.buildingId;
  }
  if (scope.kind === 'floor') {
    if (input.floorId !== undefined && input.floorId !== scope.floorId)
      valid = false;
    input.floorId = scope.floorId;
  }
  const result = roomListInputSchema.safeParse(input);
  return {
    valid: valid && result.success,
    input: result.success ? result.data : { page: 1, pageSize: 20 },
  };
};
