import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { EmptyState, QueryState } from '@/components/states';
import { getFloors } from '@/features/properties/api/floor-queries';
import type {
  Building,
  Floor,
} from '@/features/properties/api/hierarchy-contracts';
import { FloorCreateDialog } from '@/features/properties/hierarchy/components/floor-form';
import { floorHref } from '@/features/properties/navigation/property-links';
import {
  HierarchyDetailLink,
  HierarchyDetailSection,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { HierarchyFilters } from '@/features/properties/shared/components/hierarchy-filters';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import type { HierarchyFilterModel } from '@/features/properties/shared/lib/control-models';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

export const FloorListContent = ({
  building,
  readFailed = false,
  filters,
}: {
  building: Building;
  readFailed?: boolean;
  filters: HierarchyFilterModel;
}) => {
  const { actor } = useSession();
  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);
  const context = usePropertyContext();
  const location = useLocation();
  const query = useQuery({
    queryKey: hierarchyKeys.floors(
      actor,
      building.propertyId,
      building.id,
      filters.input,
    ),
    queryFn: ({ signal }) =>
      getFloors(building.propertyId, building.id, filters.input, signal),
    enabled: context.can('property.read') && filters.valid,
  });
  const returnTo = `${location.pathname}${location.search}`;
  const getFloorHref = (item: Floor) =>
    floorHref(building.propertyId, building.id, item.id, returnTo);

  return (
    <>
      {!readFailed && (
        <HierarchyDetailSection
          title="Tầng"
          actions={
            context.can('property.manage') &&
            context.property?.status === 'active' &&
            building.status === 'active'
              ? [
                  hierarchyCreateAction('create-floor', 'Tạo tầng', () => {
                    opener.current = document.activeElement as HTMLElement;
                    setCreating(true);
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
                  rowActions={(item) => (
                    <div className="flex flex-wrap justify-end gap-2">
                      <HierarchyDetailLink
                        to={getFloorHref(item)}
                        label={`tầng ${item.code} · ${item.name}`}
                      />
                    </div>
                  )}
                  columns={[
                    {
                      id: 'name',
                      header: 'Tầng',
                      cell: (item) => (
                        <TablePrimaryLink href={getFloorHref(item)}>
                          {item.code} · {item.name}
                        </TablePrimaryLink>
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
        </HierarchyDetailSection>
      )}
      {creating && (
        <FloorCreateDialog
          propertyId={building.propertyId}
          buildingId={building.id}
          close={() => setCreating(false)}
          restoreFocus={() => restoreHierarchyFocus(opener)}
        />
      )}
    </>
  );
};

export const FloorList = (props: {
  building: Building;
  readFailed?: boolean;
}) => {
  const filters = useHierarchyFilters();

  return <FloorListContent {...props} filters={filters} />;
};
