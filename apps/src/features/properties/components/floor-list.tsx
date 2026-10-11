import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';

import { DataTable } from '@/components/data-display';
import { PageSection, createPageAction } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { QueryState } from '@/features/access/components/access-common';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { getFloors } from '../api/floor-queries';
import type { Building } from '../api/hierarchy-contracts';
import { floorHref } from '../lib/property-navigation';

import {
  HierarchyFilters,
  PropertyStatus,
  useHierarchyFilters,
} from './property-list';

export const FloorList = ({ building }: { building: Building }) => {
  const { actor } = useSession();
  const context = usePropertyContext();
  const filters = useHierarchyFilters();
  const location = useLocation();
  const query = useQuery({
    queryKey: actorQueryKey(
      actor,
      'floors',
      building.propertyId,
      building.id,
      filters.input,
    ),
    queryFn: ({ signal }) =>
      getFloors(building.propertyId, building.id, filters.input, signal),
    enabled: context.can('property.read') && filters.valid,
  });
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <PageSection
      title="Tầng"
      actions={
        context.can('property.manage') &&
        context.property?.status === 'active' &&
        building.status === 'active'
          ? [
              createPageAction({
                id: 'create-floor',
                label: 'Tạo tầng',
                to: floorHref(
                  building.propertyId,
                  building.id,
                  'new',
                  returnTo,
                ),
              }),
            ]
          : []
      }
    >
      <div className="space-y-4">
        <HierarchyFilters filters={filters} label="tầng" />
        {!filters.valid ? (
          <EmptyState
            title="Bộ lọc không hợp lệ"
            description="Xóa bộ lọc để xem tầng trong tòa nhà."
          />
        ) : (
          <QueryState
            pending={query.isPending && context.status === 'ready'}
            error={query.error}
            retry={() => void query.refetch()}
          />
        )}
        {filters.valid &&
          query.data &&
          !query.isError &&
          (query.data.items.length ? (
            <DataTable
              label="Danh sách tầng"
              data={query.data.items}
              getRowId={(item) => item.id}
              columns={[
                {
                  id: 'name',
                  header: 'Tầng',
                  cell: (item) => (
                    <Link
                      className="inline-flex min-h-11 items-center break-words underline"
                      to={floorHref(
                        building.propertyId,
                        building.id,
                        item.id,
                        returnTo,
                      )}
                    >
                      {item.code} · {item.name}
                    </Link>
                  ),
                },
                {
                  id: 'status',
                  header: 'Trạng thái',
                  cell: (item) => <PropertyStatus status={item.status} />,
                },
                {
                  id: 'displayOrder',
                  header: 'Thứ tự hiển thị',
                  cell: (item) => item.displayOrder ?? 'Chưa thiết lập',
                },
              ]}
              pagination={{
                page: filters.input.page,
                pageSize: filters.input.pageSize,
                totalRecords: query.data.totalCount,
                totalPages: Math.max(
                  1,
                  Math.ceil(query.data.totalCount / filters.input.pageSize),
                ),
              }}
              onPageChange={(page) => filters.update('page', String(page))}
            />
          ) : (
            <EmptyState
              title={
                filters.input.page > 1
                  ? 'Trang không có dữ liệu'
                  : filters.input.search || filters.input.status
                    ? 'Không tìm thấy tầng'
                    : 'Chưa có tầng'
              }
              description="Tầng là cấu trúc tùy chọn. Có thể tạo tầng khi khu trọ và tòa nhà đang hoạt động và có quyền quản lý."
            />
          ))}
      </div>
    </PageSection>
  );
};
