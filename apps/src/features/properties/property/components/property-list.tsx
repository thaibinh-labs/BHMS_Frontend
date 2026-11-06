import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { PageContent, PageShell } from '@/components/layouts';
import { EmptyState, QueryState } from '@/components/states';
import { getProperties } from '@/features/properties/api/properties';
import type { Property } from '@/features/properties/api/property-contracts';
import { propertyHref } from '@/features/properties/navigation/property-links';
import { PropertyCreateDialog } from '@/features/properties/property/components/property-form';
import { HierarchyDetailLink } from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { HierarchyFilters } from '@/features/properties/shared/components/hierarchy-filters';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

export const PropertyList = () => {
  const { actor } = useSession();
  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);
  const location = useLocation();
  const filters = useHierarchyFilters();
  const query = useQuery({
    queryKey: hierarchyKeys.properties(actor, filters.input),
    queryFn: ({ signal }) => getProperties(filters.input, signal),
    enabled: Boolean(actor && filters.valid),
  });
  const create = Boolean(
    actor?.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );
  const returnTo = `${location.pathname}${location.search}`;
  const getPropertyHref = (item: Property) => propertyHref(item.id, returnTo);

  return (
    <PageShell
      breadcrumbCollapse="leading"
      title="Khu trọ và phòng"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng' },
      ]}
      actions={
        create
          ? [
              hierarchyCreateAction('create-property', 'Tạo khu trọ', () => {
                opener.current = document.activeElement as HTMLElement;
                setCreating(true);
              }),
            ]
          : []
      }
    >
      <PageContent
        toolbar={<HierarchyFilters filters={filters} label="khu trọ" />}
      >
        {!filters.valid ? (
          <EmptyState
            title="Bộ lọc không hợp lệ"
            description="Xóa bộ lọc để trở về danh sách khu trọ."
          />
        ) : (
          <QueryState
            pending={query.isPending}
            error={query.error}
            retry={() => void query.refetch()}
          />
        )}
        {query.isFetching && !query.isPending && (
          <p role="status">Đang cập nhật danh sách…</p>
        )}
        {filters.valid &&
          query.data &&
          !query.isError &&
          (query.data.items.length ? (
            <DataTable<Property>
              label="Danh sách khu trọ"
              data={query.data.items}
              getRowId={(item) => item.id}
              rowActions={(item) => (
                <HierarchyDetailLink
                  to={getPropertyHref(item)}
                  label={`khu trọ ${item.code} · ${item.name}`}
                />
              )}
              columns={[
                {
                  id: 'name',
                  header: 'Khu trọ',
                  cell: (item) => (
                    <TablePrimaryLink href={getPropertyHref(item)}>
                      <span className="font-medium">
                        {item.code} · {item.name}
                      </span>
                    </TablePrimaryLink>
                  ),
                },
                {
                  id: 'status',
                  header: 'Trạng thái',
                  cell: (item) => <PropertyStatus status={item.status} />,
                },
                {
                  id: 'address',
                  header: 'Địa chỉ',
                  cell: (item) => (
                    <span className="break-words">
                      {item.address ?? 'Chưa có địa chỉ'}
                    </span>
                  ),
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
                    ? 'Không tìm thấy khu trọ'
                    : 'Chưa có khu trọ'
              }
              description={
                filters.input.page > 1
                  ? 'Về trang đầu hoặc xóa bộ lọc để tiếp tục.'
                  : 'Chỉ hiển thị khu trọ trong phạm vi bạn được truy cập.'
              }
            />
          ))}
      </PageContent>
      {creating && (
        <PropertyCreateDialog
          close={() => setCreating(false)}
          restoreFocus={() => restoreHierarchyFocus(opener)}
        />
      )}
    </PageShell>
  );
};
