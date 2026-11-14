import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { floorsApi } from '@/features/properties/api/floor-queries';
import type { Building } from '@/features/properties/api/hierarchy-contracts';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import { useStructureFloors } from '@/features/properties/structure/hooks/use-structure-pages';
import { usePropertyContext } from '@/lib/property-context';
import { floorFilterKeys } from '@/lib/property-workspace-search';
import { useSession } from '@/lib/session/session-provider';

import type { Search } from '../structure-types';

export const useStructureBranch = (
  building: Building,
  search: Search,
  ready: (value: boolean) => void,
) => {
  const context = usePropertyContext();
  const { actor } = useSession();

  const input = search.branchInput(building.id);
  const floorId = input.structureFloorId ?? '';

  const filters = useHierarchyFilters(
    floorFilterKeys,
    building.id,
    search.branchFilters(building.id),
  );
  const floors = useStructureFloors(
    building.propertyId,
    building.id,
    filters.input,
    search.valid && filters.valid && context.can('property.read'),
  );

  const floor = useQuery({
    queryKey: propertyKeys.floor(
      actor,
      building.propertyId,
      building.id,
      floorId,
    ),
    queryFn: ({ signal }) =>
      floorsApi.detail(building.propertyId, building.id, floorId, signal),
    enabled: search.valid && Boolean(floorId) && context.can('property.read'),
  });

  const active =
    context.property?.status === 'active' && building.status === 'active';

  const [roomsReady, setRoomsReady] = React.useState('');

  const roomReady = React.useCallback(
    (value: boolean) => setRoomsReady(value ? floorId : ''),
    [floorId],
  );

  const floorReady = Boolean(floor.data || floor.error);
  const empty =
    floors.ready &&
    !floors.error &&
    floors.totalCount === 0 &&
    !filters.input.search &&
    !filters.input.status;
  const firstFloor = floors.items[0]?.id;
  const missingFloor =
    (
      floor.error as {
        status?: number;
      } | null
    )?.status === 404;

  React.useEffect(() => {
    if (
      (!floorId || missingFloor) &&
      floors.ready &&
      !floors.error &&
      firstFloor &&
      firstFloor !== floorId
    )
      search.selectFloor(firstFloor, building.id, true);
  }, [
    floorId,
    missingFloor,
    floors.ready,
    floors.error,
    firstFloor,
    building.id,
    search,
  ]);

  React.useEffect(() => {
    ready(
      floors.ready &&
        (empty ||
          floors.blocked ||
          (!floorId && !firstFloor) ||
          floor.isError ||
          (floorReady && roomsReady === floorId))
        ? true
        : false,
    );

    return () => ready(false);
  }, [
    building.id,
    floors.ready,
    floors.blocked,
    empty,
    floorReady,
    floor.isError,
    floorId,
    firstFloor,
    roomsReady,
    ready,
  ]);

  return { input, floorId, filters, floors, floor, active, roomReady };
};
