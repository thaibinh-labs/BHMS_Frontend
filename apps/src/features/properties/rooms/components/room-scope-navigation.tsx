import { ChevronDown, ChevronRight } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  useBuildingLocationPages,
  useFloorLocationPages,
} from '@/features/properties/shared/hooks/use-hierarchy-location-pages';
import type { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';
import { usePropertyContext } from '@/lib/property-context';

export const RoomScopeNavigation = ({
  propertyId,
  buildingId,
  floorId,
  independentOnly = false,
  locations,
  select,
}: {
  propertyId: string;
  buildingId?: string;
  floorId?: string;
  independentOnly?: boolean;
  locations: ReturnType<typeof useRoomLocations>;
  select: (
    buildingId?: string,
    floorId?: string,
    independentOnly?: boolean,
  ) => void;
}) => {
  const context = usePropertyContext();
  const location = useLocation();
  const [expanded, setExpanded] = React.useState('');
  const groupId = React.useId();
  const buildings = useBuildingLocationPages(
    propertyId,
    context.can('property.read'),
  );
  const floors = useFloorLocationPages(
    propertyId,
    expanded,
    context.can('property.read') && Boolean(expanded),
  );

  const scopeLink = (
    label: string,
    nextBuilding?: string,
    nextFloor?: string,
    nextIndependent = false,
  ) => {
    const params = new URLSearchParams(location.search);
    params.delete('roomPage');
    params.delete('roomPreviewId');
    params.delete('roomIndependentOnly');
    if (nextIndependent) params.set('roomIndependentOnly', 'true');
    if (nextBuilding) params.set('roomBuildingId', nextBuilding);
    else params.delete('roomBuildingId');
    if (nextFloor) params.set('roomFloorId', nextFloor);
    else params.delete('roomFloorId');

    return (
      <Link
        className="flex min-h-11 min-w-0 items-center rounded-control px-2 text-sm text-primary [overflow-wrap:anywhere] focus-visible:ring-2 focus-visible:ring-ring aria-[current=location]:bg-accent aria-[current=location]:font-semibold"
        aria-current={
          (buildingId ?? '') === (nextBuilding ?? '') &&
          (floorId ?? '') === (nextFloor ?? '') &&
          independentOnly === nextIndependent
            ? 'location'
            : undefined
        }
        to={`${location.pathname}?${params}`}
        onClick={(event) => {
          if (
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          select(nextBuilding, nextFloor, nextIndependent);
        }}
      >
        {label}
      </Link>
    );
  };

  const paging = (query: typeof buildings, label: string) => (
    <>
      <QueryState
        pending={query.isPending}
        error={!query.data ? query.error : undefined}
        retry={() => void query.refetch()}
      />
      {query.data && query.isError && (
        <p role="alert" className="text-sm text-destructive">
          Không thể tải thêm {label}. Các vị trí đã tải vẫn được giữ.
        </p>
      )}
      {(query.hasNextPage || (query.data && query.isError)) && (
        <Button
          variant="secondary"
          disabled={query.isFetching}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isError
            ? `Thử tải thêm ${label}`
            : query.isFetchingNextPage
              ? 'Đang tải thêm…'
              : `Tải thêm ${label}`}
        </Button>
      )}
    </>
  );

  return (
    <nav
      aria-label="Vị trí phòng"
      className="min-w-0 space-y-3 [overflow-wrap:anywhere]"
    >
      {(buildingId || floorId) && (
        <div className="space-y-1 rounded-control border p-2 text-sm">
          <p className="font-medium">Vị trí đang chọn</p>
          {buildingId && (
            <p>
              {locations.building.data?.name ?? 'Tòa nhà chưa tải được tên'}
            </p>
          )}
          {floorId &&
            (buildingId ? (
              <p>{locations.floor.data?.name ?? 'Tầng chưa tải được tên'}</p>
            ) : (
              <p>Tầng chưa xác định tòa nhà. Dùng Xóa vị trí để chọn lại.</p>
            ))}
          {(locations.building.isError ||
            (buildingId && floorId && locations.floor.isError)) && (
            <Button
              variant="secondary"
              onClick={() => {
                void locations.building.refetch();
                if (floorId && buildingId) void locations.floor.refetch();
              }}
            >
              Tải lại vị trí đã chọn
            </Button>
          )}
        </div>
      )}
      <ul className="space-y-1">
        <li>{scopeLink('Tất cả phòng trong khu trọ')}</li>
        <li>{scopeLink('Phòng độc lập', undefined, undefined, true)}</li>
        {buildings.items.map((building) => (
          <li key={building.id} className="min-w-0">
            <div className="flex min-w-0 items-start">
              <Button
                variant="ghost"
                className="min-h-11 shrink-0"
                aria-label={`${expanded === building.id ? 'Thu gọn' : 'Mở rộng'} tòa nhà ${building.code}`}
                aria-expanded={expanded === building.id}
                aria-controls={`${groupId}-${building.id}`}
                onClick={() =>
                  setExpanded(expanded === building.id ? '' : building.id)
                }
              >
                {expanded === building.id ? (
                  <ChevronDown aria-hidden="true" className="size-4" />
                ) : (
                  <ChevronRight aria-hidden="true" className="size-4" />
                )}
              </Button>
              {scopeLink(
                `${building.code} · ${building.name}${building.status === 'inactive' ? ' (ngưng hoạt động)' : ''}`,
                building.id,
              )}
            </div>
            {expanded === building.id && (
              <div
                id={`${groupId}-${building.id}`}
                className="ml-5 space-y-2 border-l pl-2"
              >
                <ul>
                  {floors.items.map((floor) => (
                    <li key={floor.id}>
                      {scopeLink(
                        `${floor.code} · ${floor.name}${floor.status === 'inactive' ? ' (ngưng hoạt động)' : ''}`,
                        building.id,
                        floor.id,
                      )}
                    </li>
                  ))}
                </ul>
                {paging(floors, 'tầng')}
                {floors.data && !floors.items.length && !floors.isError && (
                  <p className="text-sm text-muted-foreground">
                    Chưa có tầng trong tòa nhà.
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {paging(buildings, 'tòa nhà')}
      {buildings.data && !buildings.items.length && !buildings.isError && (
        <p className="text-sm text-muted-foreground">
          Khu trọ chưa có tòa nhà. Phòng có thể trực thuộc khu trọ.
        </p>
      )}
    </nav>
  );
};
