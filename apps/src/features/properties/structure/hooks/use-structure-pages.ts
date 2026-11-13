import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { getBuildings } from '@/features/properties/api/building-queries';
import { getFloors } from '@/features/properties/api/floor-queries';
import { propertyKeys } from '@/features/properties/api/property-keys';
import type { RoomListInput } from '@/features/properties/api/room-contracts';
import { roomsApi } from '@/features/properties/api/room-queries';
import type { HierarchyListInput } from '@/lib/api-contracts';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

type Page<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
};

/** Legacy URLs identify an anchor, never a number of pages to fetch eagerly. */
export const structureWindow = (input: {
  page?: number;
  pageSize?: number;
}) => ({
  page: Math.floor((((input.page ?? 1) - 1) * (input.pageSize ?? 20)) / 20) + 1,
  pageSize: 20,
});

const useStructurePages = <
  T extends {
    id: string;
  },
>(
  queryKey: readonly unknown[],
  initialPage: number,
  read: (page: number, signal: AbortSignal) => Promise<Page<T>>,
  enabled: boolean,
) => {
  const t = useTranslate();

  const client = useQueryClient();

  const valid =
    Number.isSafeInteger(initialPage) &&
    initialPage >= 1 &&
    initialPage <= 2147483647;

  const query = useInfiniteQuery({
    queryKey,
    initialPageParam: initialPage,
    queryFn: ({ pageParam, signal }) => read(pageParam, signal),
    getNextPageParam: (last, _pages, requested) =>
      last.items.length &&
      requested < 2147483647 &&
      requested * last.pageSize < last.totalCount
        ? requested + 1
        : undefined,
    getPreviousPageParam: (_first, _pages, requested) =>
      requested > 1 ? requested - 1 : undefined,
    enabled: enabled && valid,
    meta: { feedback: 'silent' },
  });

  const status = (
    query.error as {
      status?: number;
    } | null
  )?.status;
  const direction =
    client.getQueryState(queryKey)?.fetchMeta?.fetchMore?.direction;
  const blocked = [401, 403, 404].includes(status ?? 0);
  const items =
    blocked || !enabled
      ? []
      : [
          ...new Map(
            query.data?.pages
              .flatMap((page) => page.items)
              .map((item) => [item.id, item]) ?? [],
          ).values(),
        ];
  const error = valid
    ? query.error
    : {
        kind: 'validation',
        status: 400,
        title: t('properties:invalidDataLoadingLocation'),
        fieldErrors: {},
      };

  return {
    ...query,
    isFetchNextPageError: query.isError && direction === 'forward',
    isFetchPreviousPageError: query.isError && direction === 'backward',
    error,
    items,
    blocked,
    isPending: valid && query.isPending,
    ready: !valid || Boolean(query.data || query.error),
    totalCount: query.data?.pages[0]?.totalCount,
  };
};

export const useStructureRooms = (propertyId: string, input: RoomListInput) => {
  const { actor } = useSession();
  const context = usePropertyContext();

  const window = structureWindow(input);
  const scoped = { ...input, ...window };

  return useStructurePages(
    propertyKeys.structureRooms(actor, propertyId, scoped),
    window.page,
    (page, signal) => roomsApi.list(propertyId, { ...scoped, page }, signal),
    context.can('property.read') && context.property?.id === propertyId,
  );
};

export const useStructureBuildings = (
  propertyId: string,
  input: HierarchyListInput,
  enabled: boolean,
) => {
  const { actor } = useSession();

  const scoped = { ...input, ...structureWindow(input) };

  return useStructurePages(
    propertyKeys.structureBuildings(actor, propertyId, scoped),
    scoped.page,
    (page, signal) => getBuildings(propertyId, { ...scoped, page }, signal),
    enabled,
  );
};

export const useStructureFloors = (
  propertyId: string,
  buildingId: string,
  input: HierarchyListInput,
  enabled: boolean,
) => {
  const { actor } = useSession();

  const scoped = { ...input, ...structureWindow(input) };

  return useStructurePages(
    propertyKeys.structureFloors(actor, propertyId, buildingId, scoped),
    scoped.page,
    (page, signal) =>
      getFloors(propertyId, buildingId, { ...scoped, page }, signal),
    enabled,
  );
};
