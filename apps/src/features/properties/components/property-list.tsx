import { useQuery } from '@tanstack/react-query';
import { FilterX } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';

import { DataTable, StatusBadge } from '@/components/data-display';
import { PageShell, PageContent } from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { QueryState } from '@/features/access/components/access-common';
import type { Property } from '@/lib/api-contracts';
import { actorQueryKey } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { getProperties } from '../api/properties';
import { propertyHref } from '../lib/property-navigation';

import { HierarchyDetailLink } from './hierarchy-detail-presentation';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from './hierarchy-form-dialog';
import { PropertyCreateDialog } from './property-form';

export const useHierarchyFilters = () => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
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
  const [searchDraft, setSearchDraft] = React.useState(search);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();
  const composing = React.useRef(false);
  const localNavigation = React.useRef<string | null>(null);
  const cancelPending = () => clearTimeout(timer.current);
  const update = (key: string, value: string) => {
    if (key === 'page') {
      cancelPending();
      setSearchDraft(search);
    }
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    localNavigation.current = next.toString();
    setParams(next, { replace: true });
  };
  const applySearch = React.useRef(update);
  applySearch.current = update;
  const changeSearch = (value: string) => {
    setSearchDraft(value);
    cancelPending();
    if (!composing.current)
      timer.current = setTimeout(() => applySearch.current('q', value), 350);
  };
  React.useEffect(() => {
    if (
      localNavigation.current !==
      new URLSearchParams(location.search).toString()
    ) {
      cancelPending();
      composing.current = false;
      setSearchDraft(new URLSearchParams(location.search).get('q') ?? '');
    }
    localNavigation.current = null;
  }, [location.key, location.pathname, location.search]);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const reset = () => {
    cancelPending();
    composing.current = false;
    setSearchDraft('');
    const next = new URLSearchParams(params);
    ['q', 'status', 'page', 'pageSize'].forEach((key) => next.delete(key));
    localNavigation.current = next.toString();
    setParams(next, { replace: true });
  };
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
    searchDraft,
    changeSearch,
    compositionStart: () => {
      composing.current = true;
      cancelPending();
    },
    compositionEnd: (value: string) => {
      composing.current = false;
      changeSearch(value);
    },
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
  <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-end">
    <label
      className="grid min-w-0 gap-2 text-sm sm:w-72"
      htmlFor="hierarchy-search"
    >
      Tìm {label}
      <Input
        id="hierarchy-search"
        className="min-h-11"
        type="search"
        maxLength={100}
        value={filters.searchDraft}
        onChange={(event) => filters.changeSearch(event.target.value)}
        onCompositionStart={filters.compositionStart}
        onCompositionEnd={(event) =>
          filters.compositionEnd(event.currentTarget.value)
        }
      />
    </label>
    <label
      className="grid min-w-0 gap-2 text-sm sm:w-56"
      htmlFor="hierarchy-status"
    >
      Trạng thái
      <Select
        value={filters.input.status ?? 'all'}
        onValueChange={(value) =>
          filters.update('status', value === 'all' ? '' : value)
        }
      >
        <SelectTrigger id="hierarchy-status" className="min-h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả trạng thái</SelectItem>
          <SelectItem value="active">Hoạt động</SelectItem>
          <SelectItem value="inactive">Ngưng hoạt động</SelectItem>
        </SelectContent>
      </Select>
    </label>
    {(filters.active || filters.searchDraft) && (
      <Button variant="secondary" className="min-h-11" onClick={filters.reset}>
        <FilterX className="size-4" aria-hidden="true" />
        Xóa bộ lọc
      </Button>
    )}
  </div>
);

export const PropertyList = () => {
  const { actor } = useSession();
  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);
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
                  to={propertyHref(item.id, returnTo)}
                  label={`khu trọ ${item.code} · ${item.name}`}
                />
              )}
              columns={[
                {
                  id: 'name',
                  header: 'Khu trọ',
                  cell: (item) => (
                    <Link
                      className="inline-flex min-h-11 items-center break-words font-medium underline-offset-4 hover:underline"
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
      {creating && (
        <PropertyCreateDialog
          close={() => setCreating(false)}
          restoreFocus={() => restoreHierarchyFocus(opener)}
        />
      )}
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
