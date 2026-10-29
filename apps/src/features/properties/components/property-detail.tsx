import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CirclePause,
  CirclePlay,
  History,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState, QueryState } from '@/components/states';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { auditEntry } from '@/config/audit-entry';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { getBuildings } from '../api/building-queries';
import type { Building } from '../api/hierarchy-contracts';
import { getProperty } from '../api/properties';
import type { Property } from '../api/property-contracts';
import { useHierarchyFilters } from '../hooks/use-hierarchy-filters';
import { buildingHref, propertyReturnHref } from '../lib/property-navigation';

import { BuildingCreateDialog } from './building-form';
import {
  HierarchyDetailLink,
  HierarchyDetailSection,
  HierarchyFact,
} from './hierarchy-detail-presentation';
import { HierarchyFilters } from './hierarchy-filters';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from './hierarchy-form-dialog';
import { PropertyDialog } from './property-form';
import { PropertyStatus } from './property-list';
import { RoomListSection } from './room-list-section';

export const PropertyDetail = ({ id }: { id: string }) => {
  const context = usePropertyContext();
  const client = useQueryClient();
  const { actor } = useSession();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'rooms';
  const filters = useHierarchyFilters();
  const [snapshot, setSnapshot] = React.useState<Property | null>(
    context.property,
  );
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [creating, setCreating] = React.useState(false);
  const createOpener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  React.useEffect(() => {
    if (context.property?.id === id) setSnapshot(context.property);
  }, [context.property, id]);
  const ready = context.status === 'ready' && context.property?.id === id;
  const buildings = useQuery({
    queryKey: hierarchyKeys.buildings(actor, id, filters.input),
    queryFn: ({ signal }) => getBuildings(id, filters.input, signal),
    enabled:
      ready &&
      tab === 'structure' &&
      context.can('property.read') &&
      filters.valid,
  });
  const retry = async () => {
    await client.fetchQuery({
      queryKey: hierarchyKeys.property(actor, id),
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
  const getBuildingHref = (item: Building) =>
    buildingHref(id, item.id, `${location.pathname}${location.search}`);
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
      if (allowed) {
        const current = await client.fetchQuery({
          queryKey: hierarchyKeys.property(actor, id),
          queryFn: ({ signal }) => getProperty(id, signal),
          staleTime: 0,
        });
        setSnapshot(current);
        setMode(next);
      }
    } catch {
      /* Provider supplies persistent recovery. */
    } finally {
      setOpening(false);
    }
  };
  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={
        snapshot ? `${snapshot.code} · ${snapshot.name}` : 'Chi tiết khu trọ'
      }
      headingPresentation="compact"
      contentWidth="wide"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        {
          label: 'Khu trọ và phòng',
          href: propertyReturnHref(location.search),
        },
        { label: snapshot?.name ?? 'Chi tiết khu trọ' },
      ]}
      actions={[
        backToListAction(propertyReturnHref(location.search)),
        ...(snapshot && context.can('access.users.manage')
          ? [
              {
                id: 'manage-property-access',
                kind: 'link' as const,
                label: 'Quản lý phân quyền khu trọ',
                shortLabel: 'Quản lý phân quyền',
                icon: <ShieldCheck className="size-4" aria-hidden="true" />,
                to: `/app/access?propertyId=${id}`,
              },
            ]
          : []),
        ...(context.can('property.manage')
          ? [
              {
                id: 'edit-property',
                kind: 'command' as const,
                label: 'Chỉnh sửa khu trọ',
                shortLabel: 'Chỉnh sửa',
                icon: <Pencil aria-hidden="true" />,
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
                shortLabel:
                  snapshot?.status === 'inactive'
                    ? 'Kích hoạt lại'
                    : 'Ngưng hoạt động',
                icon:
                  snapshot?.status === 'inactive' ? (
                    <CirclePlay aria-hidden="true" />
                  ) : (
                    <CirclePause aria-hidden="true" />
                  ),
                tone:
                  snapshot?.status === 'inactive'
                    ? ('success' as const)
                    : ('destructive' as const),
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
        ...(ready && context.can('audit.read')
          ? [
              {
                id: 'audit-history',
                kind: 'link' as const,
                label: 'Lịch sử thao tác',
                shortLabel: 'Lịch sử',
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  id,
                  undefined,
                  undefined,
                  location.pathname + location.search,
                ),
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
          <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
            <HierarchyDetailSection title="Thông tin khu trọ">
              <dl className="divide-y">
                <HierarchyFact label="Tên khu trọ">
                  {snapshot.name}
                </HierarchyFact>
                <HierarchyFact label="Địa chỉ">
                  {snapshot.address ?? 'Chưa có địa chỉ'}
                </HierarchyFact>
                <HierarchyFact label="Mô tả">
                  {snapshot.description ?? 'Chưa có mô tả'}
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
            <HierarchyDetailSection title="Tổng quan">
              <dl className="divide-y">
                <HierarchyFact label="Mã khu trọ">
                  {snapshot.code}
                </HierarchyFact>
                <HierarchyFact label="Trạng thái">
                  <PropertyStatus status={snapshot.status} />
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
          </div>
          <Tabs
            value={tab}
            onValueChange={(next) =>
              setParams((current) => {
                const updated = new URLSearchParams(current);
                updated.set('tab', next);
                return updated;
              })
            }
          >
            <TabsList aria-label="Cách xem phòng">
              <TabsTrigger value="rooms">Tất cả phòng</TabsTrigger>
              <TabsTrigger value="structure">Theo cấu trúc</TabsTrigger>
            </TabsList>
            <TabsContent value="rooms">
              <RoomListSection scope={{ kind: 'property', propertyId: id }} />
            </TabsContent>
            <TabsContent value="structure">
              <HierarchyDetailSection
                title="Tòa nhà"
                actions={
                  context.can('property.manage') &&
                  context.property?.status === 'active'
                    ? [
                        hierarchyCreateAction(
                          'create-building',
                          'Tạo tòa nhà',
                          () => {
                            createOpener.current =
                              document.activeElement as HTMLElement;
                            setCreating(true);
                          },
                        ),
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
                        rowActions={(item) => (
                          <HierarchyDetailLink
                            to={getBuildingHref(item)}
                            label={`tòa nhà ${item.code} · ${item.name}`}
                          />
                        )}
                        columns={[
                          {
                            id: 'name',
                            header: 'Tòa nhà',
                            cell: (item) => (
                              <TablePrimaryLink href={getBuildingHref(item)}>
                                {item.code} · {item.name}
                              </TablePrimaryLink>
                            ),
                          },
                          {
                            id: 'status',
                            header: 'Trạng thái',
                            cell: (item) => (
                              <PropertyStatus status={item.status} />
                            ),
                          },
                        ]}
                        pagination={{
                          page: filters.input.page,
                          pageSize: filters.input.pageSize,
                          totalRecords: buildings.data.totalCount,
                          totalPages: Math.max(
                            1,
                            Math.ceil(
                              buildings.data.totalCount /
                                filters.input.pageSize,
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
              </HierarchyDetailSection>
            </TabsContent>
          </Tabs>
          {creating && (
            <BuildingCreateDialog
              propertyId={id}
              close={() => setCreating(false)}
              restoreFocus={() => restoreHierarchyFocus(createOpener)}
            />
          )}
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
