import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTablePagination } from '@/components/data-display';
import { PageContent } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { roomsApi } from '../api/room-queries';
import { useRoomFilters } from '../hooks/use-room-filters';
import type { RoomListScope } from '../lib/room-list-scope';

import { HierarchyDetailSection } from './hierarchy-detail-presentation';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from './hierarchy-form-dialog';
import { RoomFilters } from './room-filters';
import { RoomForm } from './room-form';
import { RoomResults } from './room-results';

export const RoomListSection = ({
  scope,
  canCreate = true,
}: {
  scope: RoomListScope;
  canCreate?: boolean;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const filters = useRoomFilters(scope);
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
  return (
    <HierarchyDetailSection
      title={title}
      actions={
        canCreate &&
        context.can('property.manage') &&
        context.property?.status === 'active'
          ? [
              hierarchyCreateAction('create-room', 'Tạo phòng', () => {
                opener.current = document.activeElement as HTMLElement;
                setCreating(true);
              }),
            ]
          : []
      }
    >
      <PageContent
        toolbar={<RoomFilters scope={scope} filters={filters} />}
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
              totalRecords={query.data.totalCount}
              onPageChange={(next) => filters.update('page', String(next))}
            />
          ) : undefined
        }
      >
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
      {creating && (
        <RoomForm
          propertyId={scope.propertyId}
          mode="create"
          returnTo={returnTo}
          initialLocation={
            scope.kind === 'property'
              ? undefined
              : {
                  buildingId: scope.buildingId,
                  floorId: scope.kind === 'floor' ? scope.floorId : undefined,
                }
          }
          close={() => setCreating(false)}
          restoreFocus={() => restoreHierarchyFocus(opener)}
        />
      )}
    </HierarchyDetailSection>
  );
};
