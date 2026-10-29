import { useQuery } from '@tanstack/react-query';

import { uuidSchema } from '@/lib/api-contracts';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { getBuildings } from '../api/building-queries';
import { getFloors } from '../api/floor-queries';

const allBuildings = async (propertyId: string, signal?: AbortSignal) => {
  const first = await getBuildings(
    propertyId,
    { page: 1, pageSize: 100 },
    signal,
  );
  const items = [...first.items];
  for (let page = 2; (page - 1) * 100 < first.totalCount; page++)
    items.push(
      ...(await getBuildings(propertyId, { page, pageSize: 100 }, signal))
        .items,
    );
  return items;
};
const allFloors = async (
  propertyId: string,
  buildingId: string,
  signal?: AbortSignal,
) => {
  const first = await getFloors(
    propertyId,
    buildingId,
    { page: 1, pageSize: 100 },
    signal,
  );
  const items = [...first.items];
  for (let page = 2; (page - 1) * 100 < first.totalCount; page++)
    items.push(
      ...(
        await getFloors(propertyId, buildingId, { page, pageSize: 100 }, signal)
      ).items,
    );
  return items;
};
export const useRoomLocations = (
  propertyId: string,
  buildingId: string,
  options: { buildings?: boolean; floors?: boolean } = {},
) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const buildings = useQuery({
    queryKey: hierarchyKeys.roomLocations(actor, propertyId, null),
    queryFn: ({ signal }) => allBuildings(propertyId, signal),
    enabled: context.can('property.read') && options.buildings !== false,
  });
  const floors = useQuery({
    queryKey: hierarchyKeys.roomLocations(actor, propertyId, buildingId),
    queryFn: ({ signal }) => allFloors(propertyId, buildingId, signal),
    enabled:
      context.can('property.read') &&
      options.floors !== false &&
      uuidSchema.safeParse(buildingId).success,
  });
  return { buildings, floors };
};
