import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTablePagination } from '@/components/data-display';
import { PageContent } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { roomsApi } from '@/features/properties/api/room-queries';
import type { RoomListScope } from '@/features/properties/navigation/room-list-scope';
import { RoomFilters } from '@/features/properties/rooms/components/room-filters';
import { RoomForm } from '@/features/properties/rooms/components/room-form';
import { RoomPreviewDrawer } from '@/features/properties/rooms/components/room-preview-drawer';
import { RoomResults } from '@/features/properties/rooms/components/room-results';
import { useRoomFilters } from '@/features/properties/rooms/hooks/use-room-filters';
import { useRoomPosition } from '@/features/properties/rooms/hooks/use-room-position';
import { useRoomPreview } from '@/features/properties/rooms/hooks/use-room-preview';
import { HierarchyDetailSection } from '@/features/properties/shared/components/hierarchy-detail-presentation';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

export const RoomWorkspace = ({
  scope,
  canCreate = true,
}: {
  scope: Exclude<RoomListScope, { kind: 'independent' }>;
  canCreate?: boolean;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const filters = useRoomFilters(scope);
  const locations = useRoomLocations(
    scope.propertyId,
    filters.input.buildingId ?? '',
    { floorId: filters.input.floorId },
  );
  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);
  const query = useQuery({
    queryKey: hierarchyKeys.rooms(actor, scope.propertyId, filters.input),
    queryFn: ({ signal }) =>
      roomsApi.list(scope.propertyId, filters.input, signal),
    enabled: context.can('property.read') && filters.valid,
  });
  const title =
    scope.kind === 'property'
      ? 'Phòng trong khu trọ'
      : scope.kind === 'building'
        ? 'Phòng trong tòa nhà'
        : 'Phòng trên tầng';
  const returnTo = location.pathname + location.search;
  const page = filters.input.page ?? 1;
  const pageSize = filters.input.pageSize ?? 20;
  const preview = useRoomPreview(filters.previewParams);
  React.useEffect(() => {
    if (preview.present) setCreating(false);
  }, [preview.present]);
  const position = useRoomPosition(
    filters.valid &&
      Boolean(query.data) &&
      !query.isError &&
      !query.isFetching &&
      !preview.present,
  );
  const branchReady =
    (!filters.input.buildingId ||
      (Boolean(locations.building.data) &&
        !locations.building.isError &&
        locations.building.data?.status === 'active')) &&
    (!filters.input.floorId ||
      (Boolean(filters.input.buildingId) &&
        Boolean(locations.floor.data) &&
        !locations.floor.isError &&
        locations.floor.data?.status === 'active'));

  return (
    <div ref={position.root} className="min-w-0 space-y-4">
      <HierarchyDetailSection
        title={title}
        actions={
          canCreate &&
          context.can('property.manage') &&
          context.property?.status === 'active'
            ? [
                {
                  ...hierarchyCreateAction('create-room', 'Tạo phòng', () => {
                    opener.current = document.activeElement as HTMLElement;
                    setCreating(true);
                  }),
                  disabledReason:
                    !filters.valid || !branchReady
                      ? 'Vị trí đã chọn phải hợp lệ và đang hoạt động để tạo phòng.'
                      : undefined,
                },
              ]
            : []
        }
      >
        <PageContent
          className="space-y-3"
          toolbar={
            <RoomFilters
              scope={scope}
              filters={filters}
              locations={locations}
            />
          }
          pagination={
            filters.valid &&
            query.data &&
            !query.isError &&
            query.data.items.length > 0 ? (
              <DataTablePagination
                currentPage={page}
                totalPages={Math.max(
                  1,
                  Math.ceil(query.data.totalCount / pageSize),
                )}
                onPageChange={(next) => filters.update('page', String(next))}
              />
            ) : undefined
          }
        >
          <h3 tabIndex={-1} data-room-results-heading className="sr-only">
            Kết quả phòng
          </h3>
          {((locations.building.isError && filters.input.buildingId) ||
            (locations.floor.isError &&
              filters.input.floorId &&
              filters.input.buildingId)) && (
            <div role="status" className="text-sm">
              <p>
                Không tải được thông tin vị trí. Danh sách vẫn dùng vị trí đã
                chọn.
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  void locations.building.refetch();
                  if (filters.input.floorId) void locations.floor.refetch();
                }}
              >
                Tải lại vị trí
              </Button>
            </div>
          )}
          {context.can('property.read') &&
            filters.valid &&
            query.data &&
            !query.isError && (
              <p role="status" className="text-sm">
                {query.data.totalCount} phòng phù hợp
              </p>
            )}
          {!context.can('property.read') && context.status === 'ready' ? (
            <ForbiddenState />
          ) : !filters.valid ? (
            <EmptyState
              title="Bộ lọc phòng không hợp lệ"
              description="Xóa bộ lọc phòng để tiếp tục trong phạm vi hiện tại."
            />
          ) : (
            <QueryState
              pending={
                context.status === 'loading' ||
                (context.can('property.read') && query.isPending)
              }
              error={context.error ?? query.error}
              retry={() => void query.refetch()}
            />
          )}
          {query.isFetching && !query.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              Đang cập nhật danh sách phòng…
            </p>
          )}
          {context.can('property.read') &&
            filters.valid &&
            query.data &&
            !query.isError &&
            (query.data.items.length ? (
              <RoomResults
                items={query.data.items}
                propertyId={scope.propertyId}
                returnTo={returnTo}
                onPreview={(id) => {
                  position.capture(id, true);
                  preview.open(id);
                }}
              />
            ) : (
              <EmptyState
                title={
                  page > 1
                    ? 'Trang không có phòng'
                    : filters.active
                      ? 'Không tìm thấy phòng'
                      : 'Chưa có phòng'
                }
                description="Chỉ hiển thị phòng trong phạm vi hiện tại. Thử thay đổi bộ lọc hoặc tạo phòng khi được phép."
              />
            ))}
          {filters.valid &&
            !query.isError &&
            query.data?.items.length === 0 &&
            page > 1 && (
              <Button
                variant="secondary"
                onClick={() => filters.update('page', '1')}
              >
                Về trang đầu
              </Button>
            )}
        </PageContent>
        {creating && !preview.present && (
          <RoomForm
            propertyId={scope.propertyId}
            mode="create"
            afterCreate="workspace"
            allowCreateAnother
            returnTo={returnTo}
            initialLocation={{
              buildingId: filters.input.buildingId,
              floorId: filters.input.floorId,
            }}
            close={() => setCreating(false)}
            restoreFocus={() => restoreHierarchyFocus(opener)}
          />
        )}
      </HierarchyDetailSection>
      {preview.present && (
        <RoomPreviewDrawer
          key={`${actor?.id}:${actor?.accessVersion}:${scope.propertyId}:${preview.id ?? 'invalid'}`}
          propertyId={scope.propertyId}
          id={preview.id}
          valid={preview.valid}
          close={preview.close}
          background={preview.background}
          restoreFocus={position.restore}
        />
      )}
    </div>
  );
};
