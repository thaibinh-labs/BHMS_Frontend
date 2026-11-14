import { useInfiniteQuery } from '@tanstack/react-query';

import { getBuildings } from '@/features/properties/api/building-queries';
import { getFloors } from '@/features/properties/api/floor-queries';
import type {
  Building,
  Floor,
} from '@/features/properties/api/hierarchy-contracts';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { useSession } from '@/lib/session/session-provider';

/** Shared infinite-query shape for selectors and scope navigation. */
const useLocationPages = <T extends Building>(
  read: (
    page: number,
    signal: AbortSignal,
  ) => Promise<{
    items: T[];
    totalCount: number;
  }>,
  propertyId: string,
  branch: string | null,
  enabled: boolean,
  search = '',
  status?: 'active' | 'inactive',
) => {
  const { actor } = useSession();

  const query = useInfiniteQuery({
    queryKey: propertyKeys.roomLocations(actor, propertyId, branch, {
      search,
      pageSize: 50,
      ...(status ? { status } : {}),
    }),
    initialPageParam: 1,
    queryFn: async ({ signal, pageParam }) => {
      return read(pageParam, signal);
    },
    getNextPageParam: (last, pages) =>
      last.items.length > 0 &&
      pages.reduce((count, page) => count + page.items.length, 0) <
        last.totalCount
        ? pages.length + 1
        : undefined,
    enabled,
  });

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  return {
    ...query,
    items: [...new Map(items.map((item) => [item.id, item])).values()],
  };
};

export const useBuildingLocationPages = (
  propertyId: string,
  enabled: boolean,
  search = '',
  status?: 'active' | 'inactive',
) => {
  return useLocationPages<Building>(
    (page, signal) =>
      getBuildings(
        propertyId,
        { page, pageSize: 50, search, ...(status ? { status } : {}) },
        signal,
      ),
    propertyId,
    null,
    enabled,
    search,
    status,
  );
};

export const useFloorLocationPages = (
  propertyId: string,
  buildingId: string,
  enabled: boolean,
  search = '',
  status?: 'active' | 'inactive',
) => {
  return useLocationPages<Floor>(
    (page, signal) =>
      getFloors(
        propertyId,
        buildingId,
        { page, pageSize: 50, search, ...(status ? { status } : {}) },
        signal,
      ),
    propertyId,
    buildingId,
    enabled,
    search,
    status,
  );
};

/** Common option projection for consumers switching between entity kinds. */
export const useHierarchyLocationPages = (
  propertyId: string,
  branch: string | null,
  enabled: boolean,
  search = '',
  status?: 'active' | 'inactive',
) => {
  return useLocationPages<Building>(
    (page, signal) =>
      branch === null
        ? getBuildings(
            propertyId,
            { page, pageSize: 50, search, ...(status ? { status } : {}) },
            signal,
          )
        : getFloors(
            propertyId,
            branch,
            { page, pageSize: 50, search, ...(status ? { status } : {}) },
            signal,
          ),
    propertyId,
    branch,
    enabled,
    search,
    status,
  );
};
