import { useQueryClient } from '@tanstack/react-query';
import {
  CirclePause,
  CirclePlay,
  History,
  Pencil,
  ShieldCheck,
} from 'lucide-react';
import * as React from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { auditEntry } from '@/config/audit-entry';
import { getProperty } from '@/features/properties/api/properties';
import type { Property } from '@/features/properties/api/property-contracts';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { PropertyDialog } from '@/features/properties/property/components/property-form';
import { RoomWorkspace } from '@/features/properties/rooms/components/room-workspace';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { PropertyStructureWorkspace } from '@/features/properties/structure/components/property-structure-workspace';
import { usePropertyContext } from '@/lib/property-context';
import { parseRoomPreview } from '@/lib/property-workspace-search';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

export const PropertyDetail = ({ id }: { id: string }) => {
  const context = usePropertyContext();
  const client = useQueryClient();
  const { actor } = useSession();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'rooms';
  const preview = parseRoomPreview(params);
  const back = propertyReturnHref(location.search);
  const directoryBack =
    new URL(back, 'https://bhms.local').pathname === '/app/properties'
      ? back
      : '/app/properties';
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
      headingAccessory={snapshot && <PropertyStatus status={snapshot.status} />}
      contentWidth={tab === 'structure' ? 'fluid' : 'wide'}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        {
          label: 'Khu trọ và phòng',
          href: directoryBack,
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
                shortLabel: 'Chỉnh sửa',
                icon: <Pencil aria-hidden="true" />,
                priority: 'secondary' as const,
                pending: opening,
                onSelect: () => void open('edit'),
              },
            ]
          : []),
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
          <Tabs
            value={tab}
            onValueChange={(next) =>
              setParams((current) => {
                const updated = new URLSearchParams(current);
                updated.set('tab', next);
                updated.delete('roomPreviewId');

                return updated;
              })
            }
          >
            {preview.present && !preview.valid && tab !== 'rooms' && (
              <div
                role="alert"
                className="space-y-2 rounded-card border p-card"
              >
                <p>Trạng thái xem nhanh phòng không hợp lệ với thẻ hiện tại.</p>
                <Button
                  variant="secondary"
                  onClick={() =>
                    setParams(
                      (current) => {
                        const next = new URLSearchParams(current);
                        next.delete('roomPreviewId');

                        return next;
                      },
                      { replace: true },
                    )
                  }
                >
                  Xóa trạng thái xem nhanh
                </Button>
              </div>
            )}
            <TabsList aria-label="Cách xem phòng">
              <TabsTrigger value="rooms">Tất cả phòng</TabsTrigger>
              <TabsTrigger value="structure">Theo cấu trúc</TabsTrigger>
              <TabsTrigger value="info">Thông tin</TabsTrigger>
            </TabsList>
            <TabsContent value="rooms">
              <RoomWorkspace scope={{ kind: 'property', propertyId: id }} />
            </TabsContent>
            <TabsContent value="structure">
              <PropertyStructureWorkspace
                key={`${actor?.id}:${actor?.accessVersion}:${id}`}
                propertyId={id}
              />
            </TabsContent>
            <TabsContent value="info">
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
            </TabsContent>
          </Tabs>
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
