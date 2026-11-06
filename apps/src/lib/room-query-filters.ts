export type RoomQueryFilters = {
  buildingId?: string;
  floorId?: string;
  typeLabel?: string;
  status?: 'available' | 'inactive' | 'occupied' | 'pending_move_in';
  search?: string;
  availableOnly?: boolean;
  independentOnly?: boolean;
  page?: number;
  pageSize?: number;
};

/** False and omission both mean unrestricted location, on the wire and in cache. */
export const normalizeRoomQueryFilters = (
  input: Readonly<RoomQueryFilters>,
): RoomQueryFilters => {
  const filters = { ...input };
  if (
    filters.independentOnly === false ||
    filters.independentOnly === undefined
  )
    delete filters.independentOnly;

  return filters;
};
