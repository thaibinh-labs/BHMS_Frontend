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
import {
  hierarchyParentReturnHref,
  propertyHref,
} from '../lib/property-navigation';

import { BuildingDialog } from './building-form';
import { FloorList } from './floor-list';
import {
  HierarchyDetailSection,
  HierarchyFact,
} from './hierarchy-detail-presentation';
import { PropertyStatus } from './property-list';
import { RoomListSection } from './room-list-section';

export const BuildingDetail = ({
  propertyId,
  id,
}: {
  propertyId: string;
  id: string;
}) => {
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const [mode, setMode] = React.useState<'edit' | 'lifecycle' | null>(null);
  const opener = React.useRef<HTMLElement | null>(null);
  const [opening, setOpening] = React.useState(false);
  const query = useQuery({
    queryKey: hierarchyKeys.building(actor, propertyId, id),
    queryFn: ({ signal }) => buildingsApi.detail(propertyId, id, signal),
    enabled: context.can('property.read'),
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
    propertyHref(propertyId),
    propertyId,
  );
  return (
    <PageShell
      breadcrumbCollapse="leading"
      title={item ? `${item.code} · ${item.name}` : 'Chi tiết tòa nhà'}
      contentWidth="wide"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        { label: item?.name ?? 'Tòa nhà' },
      ]}
      actions={[
        backToListAction(back),
        ...(item && !query.isError && context.can('property.manage')
          ? [
              {
                id: 'edit-building',
                kind: 'command' as const,
                label: 'Chỉnh sửa tòa nhà',
                shortLabel: 'Chỉnh sửa',
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                pending: opening,
                disabledReason:
                  context.property?.status !== 'active'
                    ? 'Khu trọ phải đang hoạt động.'
                    : undefined,
                onSelect: () => void open('edit'),
              },
              {
                id: 'building-lifecycle',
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
                    ? 'Ngưng hoạt động tòa nhà'
                    : 'Kích hoạt lại tòa nhà',
                pending: opening,
                disabledReason:
                  item.status === 'inactive' &&
                  context.property?.status !== 'active'
                    ? 'Kích hoạt khu trọ trước.'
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
                  'Building',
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
        error={context.error ?? query.error}
        retry={() =>
          void Promise.all([context.revalidate(), query.refetch()]).catch(
            () => undefined,
          )
        }
      />
      {item && (
        <div className="space-y-section">
          <div className="grid items-start gap-section xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-stretch">
            <HierarchyDetailSection title="Thông tin tòa nhà">
              <dl className="divide-y">
                <HierarchyFact label="Tên tòa nhà">{item.name}</HierarchyFact>
                <HierarchyFact label="Mã tòa nhà">{item.code}</HierarchyFact>
              </dl>
            </HierarchyDetailSection>
            <HierarchyDetailSection title="Tổng quan">
              <dl className="divide-y">
                <HierarchyFact label="Trạng thái">
                  <PropertyStatus status={item.status} />
                </HierarchyFact>
                <HierarchyFact label="Khu trọ">
                  <Link
                    className="inline-flex min-h-11 max-w-full items-center text-primary underline underline-offset-4"
                    to={back}
                  >
                    {context.property?.name}
                  </Link>
                </HierarchyFact>
              </dl>
            </HierarchyDetailSection>
          </div>
          <FloorList building={item} readFailed={query.isError} />
          {!query.isError && (
            <RoomListSection
              scope={{ kind: 'building', propertyId, buildingId: id }}
              canCreate={
                context.property?.status === 'active' &&
                item.status === 'active'
              }
            />
          )}
          {mode && (
            <BuildingDialog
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
