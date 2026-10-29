import { useQuery } from '@tanstack/react-query';
import { CirclePause, CirclePlay, History, Pencil } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { QueryState } from '@/components/states';
import { auditEntry } from '@/config/audit-entry';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import { buildingsApi } from '../api/building-queries';
import { floorsApi } from '../api/floor-queries';
import {
  buildingHref,
  hierarchyParentReturnHref,
  propertyHref,
} from '../lib/property-navigation';

import { FloorDialog } from './floor-form';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from './hierarchy-detail-presentation';
import { PropertyStatus } from './property-list';
import { RoomListSection } from './room-list-section';

export const FloorDetail = ({
  propertyId,
  buildingId,
  id,
}: {
  propertyId: string;
  buildingId: string;
  id: string;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  const parent = useQuery({
    queryKey: hierarchyKeys.building(actor, propertyId, buildingId),
    queryFn: ({ signal }) =>
      buildingsApi.detail(propertyId, buildingId, signal),
    enabled: context.can('property.read'),
  });
  const query = useQuery({
    queryKey: hierarchyKeys.floor(actor, propertyId, buildingId, id),
    queryFn: ({ signal }) =>
      floorsApi.detail(propertyId, buildingId, id, signal),
    enabled:
      context.can('property.read') && Boolean(parent.data) && !parent.isError,
  });
  const item = query.data;
  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    setOpening(true);
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    try {
      const access = await context.revalidate();
      if (access?.effectiveCapabilities.includes('property.manage')) {
        await query.refetch({ throwOnError: true });
        setMode(next);
      }
    } catch {
      /* Context supplies recovery. */
    } finally {
      setOpening(false);
    }
  };
  const back = hierarchyParentReturnHref(
    location.search,
    buildingHref(propertyId, buildingId),
    propertyId,
  );
  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={item ? `${item.code} · ${item.name}` : 'Chi tiết tầng'}
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        {
          label: parent.data?.name ?? 'Tòa nhà',
          href: buildingHref(propertyId, buildingId),
        },
        { label: item?.name ?? 'Tầng' },
      ]}
      actions={[
        backToListAction(back),
        ...(item &&
        !query.isError &&
        !parent.isError &&
        context.can('property.manage')
          ? [
              {
                id: 'edit-floor',
                kind: 'command' as const,
                label: 'Chỉnh sửa tầng',
                shortLabel: 'Chỉnh sửa',
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active' ||
                  parent.data?.status !== 'active'
                    ? 'Khu trọ và tòa nhà phải đang hoạt động.'
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'floor-lifecycle',
                shortLabel:
                  item.status === 'inactive'
                    ? 'Kích hoạt lại'
                    : 'Ngưng hoạt động',
                icon:
                  item.status === 'inactive' ? (
                    <CirclePlay aria-hidden="true" />
                  ) : (
                    <CirclePause aria-hidden="true" />
                  ),
                tone:
                  item.status === 'inactive'
                    ? ('success' as const)
                    : ('destructive' as const),
                kind: 'command' as const,
                label:
                  item.status === 'active'
                    ? 'Ngưng hoạt động tầng'
                    : 'Kích hoạt lại tầng',
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  (context.property?.status !== 'active' ||
                    parent.data?.status !== 'active')
                    ? 'Kích hoạt khu trọ và tòa nhà trước.'
                    : undefined,
                onSelect: () => void open('lifecycle'),
              },
            ]
          : []),
        ...(item && !query.isError && context.can('audit.read')
          ? [
              {
                id: 'audit-history',
                kind: 'link' as const,
                label: 'Lịch sử thao tác',
                shortLabel: 'Lịch sử',
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  propertyId,
                  'Floor',
                  id,
                  location.pathname + location.search,
                ),
              },
            ]
          : []),
      ]}
    >
      <QueryState
        pending={!item && (query.isPending || context.status === 'loading')}
        error={context.error ?? parent.error ?? query.error}
        retry={() =>
          void Promise.all([
            context.revalidate(),
            parent.refetch(),
            query.refetch(),
          ]).catch(() => undefined)
        }
      />
      {item && (
        <div className="space-y-section">
          <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
            <HierarchyDetailSection title="Thông tin tầng">
              <dl className="divide-y">
                <HierarchyFact label="Tên tầng">{item.name}</HierarchyFact>
                <HierarchyFact label="Mã tầng">{item.code}</HierarchyFact>
                <HierarchyFact label="Trạng thái">
                  <PropertyStatus status={item.status} />
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
            <HierarchyDetailSection title="Cấu trúc">
              <dl className="divide-y">
                <HierarchyFact label="Khu trọ">
                  <Link
                    className="inline-flex min-h-11 max-w-full items-center text-primary underline underline-offset-4"
                    to={propertyHref(propertyId)}
                  >
                    {context.property?.name}
                  </Link>
                </HierarchyFact>
                <HierarchyFact label="Tòa nhà">
                  <Link
                    className="inline-flex min-h-11 max-w-full items-center text-primary underline underline-offset-4"
                    to={buildingHref(propertyId, buildingId)}
                  >
                    {parent.data?.code} · {parent.data?.name}
                  </Link>
                </HierarchyFact>
                <HierarchyFact label="Thứ tự hiển thị">
                  {item.displayOrder ?? 'Chưa thiết lập'}
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
          </div>
          {!query.isError && !parent.isError && (
            <RoomListSection
              scope={{ kind: 'floor', propertyId, buildingId, floorId: id }}
              canCreate={
                context.property?.status === 'active' &&
                parent.data?.status === 'active' &&
                item.status === 'active'
              }
            />
          )}
          {mode && (
            <FloorDialog
              initial={item}
              mode={mode}
              close={() => setMode(null)}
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
