import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { DataTable } from '@/components/data-display';
import {
  PageShell,
  PageSection,
  backToListAction,
  createPageAction,
} from '@/components/layouts';
import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { QueryState } from '@/features/access/components/access-common';
import type { Property } from '@/lib/api-contracts';
import { actorQueryKey, usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import { getBuildings } from '../api/building-queries';
import { getProperty } from '../api/properties';
import { buildingHref, propertyReturnHref } from '../lib/property-navigation';

import { PropertyDialog } from './property-form';
import {
  HierarchyFilters,
  PropertyStatus,
  useHierarchyFilters,
} from './property-list';

export const PropertyDetail = ({ id }: { id: string }) => {
  const context = usePropertyContext();
  const client = useQueryClient();
  const { actor } = useSession();
  const location = useLocation();
  const filters = useHierarchyFilters();
  const [snapshot, setSnapshot] = React.useState<Property | null>(
    context.property,
  );
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  React.useEffect(() => {
    if (context.property?.id === id) setSnapshot(context.property);
  }, [context.property, id]);
  const ready = context.status === 'ready' && context.property?.id === id;
  const buildings = useQuery({
    queryKey: actorQueryKey(actor, 'buildings', id, filters.input),
    queryFn: ({ signal }) => getBuildings(id, filters.input, signal),
    enabled: ready && context.can('property.read') && filters.valid,
  });
  const retry = async () => {
    await client.fetchQuery({
      queryKey: actorQueryKey(actor, 'property', id),
      queryFn: ({ signal }) => getProperty(id, signal),
      staleTime: 0,
    });
    await context.revalidate();
  };
  const lifecycle = Boolean(
    ready &&
      actor?.hasGlobalPropertyAccess &&
      actor.globalCapabilities.includes('property.create'),
  );
  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setOpening(true);
    try {
      const access = await context.revalidate();
      const allowed =
        next === 'edit'
          ? access?.effectiveCapabilities.includes('property.manage')
          : access?.hasGlobalAccess &&
            access.effectiveCapabilities.includes('property.create');
      if (allowed) setMode(next);
    } catch {
      /* Provider supplies persistent recovery. */
    } finally {
      setOpening(false);
    }
  };
  return (
    <PageShell
      title={
        snapshot ? `${snapshot.code} · ${snapshot.name}` : 'Chi tiết khu trọ'
      }
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        {
          label: 'Khu trọ và phòng',
          href: propertyReturnHref(location.search),
        },
        { label: snapshot?.name ?? 'Chi tiết khu trọ' },
      ]}
      actions={[
        backToListAction(propertyReturnHref(location.search)),
        ...(context.can('property.manage')
          ? [
              {
                id: 'edit-property',
                kind: 'command' as const,
                label: 'Chỉnh sửa khu trọ',
                priority: 'primary' as const,
                pending: opening,
                onSelect: () => void open('edit'),
              },
            ]
          : []),
        ...(lifecycle
          ? [
              {
                id: 'property-lifecycle',
                kind: 'command' as const,
                label:
                  snapshot?.status === 'inactive'
                    ? 'Kích hoạt lại khu trọ'
                    : 'Ngưng hoạt động khu trọ',
                onSelect: () => void open('lifecycle'),
                pending: opening,
              },
            ]
          : []),
      ]}
    >
      {!snapshot ? (
        <QueryState
          pending={context.status === 'loading'}
          error={context.error}
          retry={() => void retry().catch(() => undefined)}
        />
      ) : (
        <div className="space-y-section">
          {context.error && (
            <QueryState
              pending={false}
              error={context.error}
              retry={() => void retry().catch(() => undefined)}
            />
          )}
          <PageSection title="Thông tin khu trọ">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted-foreground">Mã khu trọ</dt>
                <dd className="break-words font-medium">{snapshot.code}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Trạng thái</dt>
                <dd>
                  <PropertyStatus status={snapshot.status} />
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Địa chỉ</dt>
                <dd className="break-words">
                  {snapshot.address ?? 'Chưa có địa chỉ'}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Mô tả</dt>
                <dd className="break-words">
                  {snapshot.description ?? 'Chưa có mô tả'}
                </dd>
              </div>
            </dl>
          </PageSection>
          <PageSection
            title="Tòa nhà"
            actions={
              context.can('property.manage') &&
              context.property?.status === 'active'
                ? [
                    createPageAction({
                      id: 'create-building',
                      label: 'Tạo tòa nhà',
                      to: buildingHref(
                        id,
                        'new',
                        `${location.pathname}${location.search}`,
                      ),
                    }),
                  ]
                : []
            }
          >
            <div className="space-y-4">
              <HierarchyFilters filters={filters} label="tòa nhà" />
              {!filters.valid ? (
                <EmptyState
                  title="Bộ lọc không hợp lệ"
                  description="Xóa bộ lọc để xem tòa nhà trong khu trọ."
                />
              ) : (
                <QueryState
                  pending={ready && buildings.isPending}
                  error={buildings.error}
                  retry={() => void buildings.refetch()}
                />
              )}
              {filters.valid &&
                ready &&
                buildings.data &&
                !buildings.isError &&
                (buildings.data.items.length ? (
                  <DataTable
                    label="Danh sách tòa nhà"
                    data={buildings.data.items}
                    getRowId={(item) => item.id}
                    columns={[
                      {
                        id: 'name',
                        header: 'Tòa nhà',
                        cell: (item) => (
                          <Link
                            className="inline-flex min-h-11 items-center break-words underline"
                            to={buildingHref(
                              id,
                              item.id,
                              `${location.pathname}${location.search}`,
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
                    ]}
                    pagination={{
                      page: filters.input.page,
                      pageSize: filters.input.pageSize,
                      totalRecords: buildings.data.totalCount,
                      totalPages: Math.max(
                        1,
                        Math.ceil(
                          buildings.data.totalCount / filters.input.pageSize,
                        ),
                      ),
                    }}
                    onPageChange={(page) =>
                      filters.update('page', String(page))
                    }
                  />
                ) : (
                  <EmptyState
                    title={
                      filters.input.page > 1
                        ? 'Trang không có dữ liệu'
                        : filters.input.search || filters.input.status
                          ? 'Không tìm thấy tòa nhà'
                          : 'Chưa có tòa nhà'
                    }
                    description="Tòa nhà là cấu trúc tùy chọn. Có thể tạo tòa nhà khi khu trọ đang hoạt động và có quyền quản lý."
                  />
                ))}
            </div>
          </PageSection>
          {context.can('access.users.manage') && (
            <Button asChild variant="outline">
              <Link to={`/app/access?propertyId=${id}`}>
                Quản lý phân quyền khu trọ
              </Link>
            </Button>
          )}
          <p className="text-sm text-muted-foreground">
            Chưa hỗ trợ quản lý phòng. Không có dữ liệu phòng hoặc tình trạng
            cho thuê tại trang này.
          </p>
          {mode && (
            <PropertyDialog
              initial={snapshot}
              mode={mode}
              close={() => setMode(null)}
              committed={setSnapshot}
              restoreFocus={() => {
                const target = opener.current?.isConnected
                  ? opener.current
                  : document.querySelector<HTMLElement>('main button');
                target?.focus();
              }}
            />
          )}
        </div>
      )}
    </PageShell>
  );
};
