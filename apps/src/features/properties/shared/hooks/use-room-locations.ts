import { useQuery } from '@tanstack/react-query';
import * as React from 'react';

import { buildingsApi } from '@/features/properties/api/building-queries';
import { floorsApi } from '@/features/properties/api/floor-queries';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { useHierarchyLocationPages } from '@/features/properties/shared/hooks/use-hierarchy-location-pages';
import { uuidSchema } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

const useLocationOptions = (
  propertyId: string,
  branch: string | null,
  enabled: boolean,
  activeOnly = false,
) => {
  const t = useTranslate();

  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [applied, setApplied] = React.useState('');
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const composing = React.useRef(false);

  React.useEffect(() => {
    setSearch('');
    setApplied('');
    setOpen(false);

    return () => clearTimeout(timer.current);
  }, [propertyId, branch]);

  const change = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    if (!composing.current)
      timer.current = setTimeout(() => setApplied(value), 350);
  };

  const query = useHierarchyLocationPages(
    propertyId,
    branch,
    enabled && (open || (activeOnly && branch !== null)),
    applied,
    activeOnly ? 'active' : undefined,
  );

  const blocked = [401, 403, 404].includes(
    (
      query.error as {
        status?: number;
      } | null
    )?.status ?? 0,
  );

  return {
    ...query,
    blocked,
    data: blocked ? [] : query.items,
    totalCount: query.data?.pages[0]?.totalCount,
    unfiltered: applied === '',
    isPending: query.isPending && open && enabled,
    isError: query.isError && (!query.data || blocked),
    remote: {
      search,
      onSearchChange: change,
      onCompositionStart: () => {
        composing.current = true;
        clearTimeout(timer.current);
      },
      onCompositionEnd: (value: string) => {
        composing.current = false;
        change(value);
      },
      onOpenChange: (next: boolean) => {
        setOpen(next);

        if (!next) {
          clearTimeout(timer.current);
          setSearch('');
          setApplied('');
        }
      },
      hasMore: !blocked && Boolean(query.hasNextPage),
      loadingMore: query.isFetchingNextPage,
      loadMoreError:
        query.isError && Boolean(query.data) && !blocked
          ? t('properties:couldNotLoadMoreLocations')
          : undefined,
      onLoadMore: () => {
        void query.fetchNextPage();
      },
    },
  };
};

export const useRoomLocations = (
  propertyId: string,
  buildingId: string,
  options: {
    buildings?: boolean;
    floors?: boolean;
    floorId?: string;
    activeOnly?: boolean;
  } = {},
) => {
  const { actor } = useSession();
  const context = usePropertyContext();

  const readable = context.can('property.read');
  const validBuilding = uuidSchema.safeParse(buildingId).success;
  const validFloor = uuidSchema.safeParse(options.floorId).success;

  const buildings = useLocationOptions(
    propertyId,
    null,
    readable && options.buildings !== false,
    options.activeOnly,
  );
  const floors = useLocationOptions(
    propertyId,
    buildingId,
    readable && validBuilding && options.floors !== false,
    options.activeOnly,
  );

  const building = useQuery({
    queryKey: propertyKeys.building(actor, propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: readable && validBuilding,
  });
  const floor = useQuery({
    queryKey: propertyKeys.floor(
      actor,
      propertyId,
      buildingId,
      options.floorId ?? '',
    ),
    queryFn: ({ signal }) =>
      floorsApi.detail(propertyId, buildingId, options.floorId!, signal),
    enabled: readable && validBuilding && validFloor,
  });

  return {
    buildings: {
      ...buildings,
      data:
        !buildings.blocked && building.data && !building.isError
          ? [
              building.data,
              ...buildings.data.filter((item) => item.id !== buildingId),
            ]
          : buildings.data,
    },
    floors: {
      ...floors,
      data:
        !floors.blocked && floor.data && !floor.isError
          ? [
              floor.data,
              ...floors.data.filter((item) => item.id !== options.floorId),
            ]
          : floors.data,
    },
    building: {
      ...building,
      data: buildings.blocked ? undefined : building.data,
    },
    floor: { ...floor, data: floors.blocked ? undefined : floor.data },
  };
};
