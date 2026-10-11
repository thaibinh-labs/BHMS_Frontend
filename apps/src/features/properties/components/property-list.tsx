import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { PageShell, PageContent, createPageAction } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { QueryState } from '@/features/access/components/access-common';
import type { Property } from '@/lib/api-contracts';
import { actorQueryKey } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { getProperties } from '../api/properties';
import { propertyHref } from '../lib/property-navigation';

export const useHierarchyFilters = () => {
  const [params, setParams] = useSearchParams();
  const search = params.get('q') ?? '';
  const page = Number(params.get('page') ?? 1);
  const pageSize = Number(params.get('pageSize') ?? 20);
  const status = params.get('status') ?? '';
  const valid =
    Number.isSafeInteger(page) &&
    page > 0 &&
    Number.isInteger(pageSize) &&
    pageSize > 0 &&
    pageSize <= 100 &&
    search.length <= 100 &&
    ['', 'active', 'inactive'].includes(status);
  const update = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true },
    );
  const reset = () =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      ['q', 'status', 'page', 'pageSize'].forEach((key) => next.delete(key));
      return next;
    });
  return {
    input: {
      search,
      page,
      pageSize,
      status:
        status === 'active' || status === 'inactive'
          ? (status as 'active' | 'inactive')
          : undefined,
    },
    valid,
    update,
    reset,
    active: Boolean(search || status || page !== 1 || !valid),
  };
};

export const HierarchyFilters = ({
  filters,
  label,
}: {
  filters: ReturnType<typeof useHierarchyFilters>;
  label: string;
}) => (
  <div className="flex flex-wrap items-end gap-3">
    <label className="grid gap-2 text-sm" htmlFor="hierarchy-search">
      Tìm {label}
      <Input
        id="hierarchy-search"
        type="search"
        maxLength={100}
        value={filters.input.search}
        onChange={(event) => filters.update('q', event.target.value)}
      />
    </label>
    <label className="grid gap-2 text-sm" htmlFor="hierarchy-status">
      Trạng thái
      <select
        id="hierarchy-status"
        className="min-h-11 rounded-control border bg-background px-3"
        value={filters.input.status ?? ''}
        onChange={(event) => filters.update('status', event.target.value)}
      >
        <option value="">Tất cả trạng thái</option>
        <option value="active">Hoạt động</option>
        <option value="inactive">Ngưng hoạt động</option>
      </select>
    </label>
    {filters.active && (
      <Button variant="secondary" onClick={filters.reset}>
        Xóa bộ lọc
      </Button>
    )}
  </div>
);

export const PropertyList = () => {
  const { actor } = useSession();
  const location = useLocation();
  const filters = useHierarchyFilters();
  const query = useQuery({
    queryKey: actorQueryKey(actor, 'properties', filters.input),
    queryFn: ({ signal }) => getProperties(filters.input, signal),
    enabled: Boolean(actor && filters.valid),
  });
  const create = Boolean(
    actor?.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <PageShell
      title="Khu trọ và phòng"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng' },
      ]}
      actions={
        create
          ? [
              createPageAction({
                id: 'create-property',
                label: 'Tạo khu trọ',
                to: `/app/properties/new?${new URLSearchParams({ returnTo })}`,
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
              columns={[
                {
                  id: 'name',
                  header: 'Khu trọ',
                  cell: (item) => (
                    <Link
                      className="inline-flex min-h-11 items-center break-words font-medium underline"
                      to={propertyHref(item.id, returnTo)}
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
    </PageShell>
  );
};

export const PropertyStatus = ({
  status,
}: {
  status: 'active' | 'inactive';
}) => (
  <StatusBadge
    label={status === 'active' ? 'Hoạt động' : 'Ngưng hoạt động'}
    tone={status === 'active' ? 'success' : 'secondary'}
  />
);
