import { useQuery } from '@tanstack/react-query';
import { CirclePause, CirclePlay, History, Pencil } from 'lucide-react';
import * as React from 'react';
import { Link, Navigate, useLocation } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { ForbiddenState, QueryState, EmptyState } from '@/components/states';
import { auditEntry } from '@/config/audit-entry';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

import type { RoomRead } from '../api/room-contracts';
import { roomsApi } from '../api/room-queries';
import {
  buildingHref,
  floorHref,
  propertyHref,
  propertyReturnHref,
  roomsHref,
  legacyRoomListHref,
} from '../lib/property-navigation';

import {
  HierarchyDetailSection,
  HierarchyFact,
} from './hierarchy-detail-presentation';
import { RoomForm } from './room-form';
import { RoomStatus, roomMoney } from './room-presentation';
export const RoomList = ({ propertyId }: { propertyId: string }) => {
  const location = useLocation();
  const target = legacyRoomListHref(propertyId, location.search);
  return target ? (
    <Navigate replace to={target} />
  ) : (
    <PageShell
      title="Phòng"
      actions={[backToListAction(roomsHref(propertyId))]}
    >
      <EmptyState
        title="Bộ lọc phòng không hợp lệ"
        description="Trở về khu trọ để chọn lại bộ lọc."
      />
    </PageShell>
  );
};
export const RoomDetail = ({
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
  const [snapshot, setSnapshot] = React.useState<RoomRead>();
  const [opening, setOpening] = React.useState(false);
  const query = useQuery({
    queryKey: hierarchyKeys.room(actor, propertyId, id),
    queryFn: ({ signal }) => roomsApi.detail(propertyId, id, signal),
    enabled: context.can('property.read'),
  });
  const open = async (next: 'edit' | 'lifecycle') => {
    if (opening) return;
    setOpening(true);
    try {
      const authority = await context.revalidate();
      if (!authority?.effectiveCapabilities.includes('property.manage')) return;
      const fresh = await query.refetch({ throwOnError: true });
      if (fresh.data) {
        setSnapshot(fresh.data);
        setMode(next);
      }
    } catch {
      // Query and context own error feedback.
    } finally {
      setOpening(false);
    }
  };
  const item = query.data;
  const back = propertyReturnHref(
    location.search,
    roomsHref(propertyId),
    propertyId,
  );
  return (
    <PageShell
      title={item ? `Phòng ${item.code}` : 'Chi tiết phòng'}
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Khu trọ và phòng', href: '/app/properties' },
        {
          label: context.property?.name ?? 'Khu trọ',
          href: propertyHref(propertyId),
        },
        { label: 'Phòng', href: roomsHref(propertyId) },
        { label: item?.code ?? 'Chi tiết' },
      ]}
      actions={[
        backToListAction(back),
        ...(item && !query.isError && context.can('property.manage')
          ? [
              {
                id: 'edit',
                kind: 'command' as const,
                label: 'Chỉnh sửa phòng',
                shortLabel: 'Chỉnh sửa',
                icon: <Pencil aria-hidden="true" />,
                priority: 'primary' as const,
                pending: opening,
                onSelect: () => void open('edit'),
              },
              ...(['available', 'inactive'].includes(item.status)
                ? [
                    {
                      id: 'lifecycle',
                      kind: 'command' as const,
                      label:
                        item.status === 'available'
                          ? 'Ngưng hoạt động'
                          : 'Kích hoạt lại',
                      icon:
                        item.status === 'available' ? (
                          <CirclePause aria-hidden="true" />
                        ) : (
                          <CirclePlay aria-hidden="true" />
                        ),
                      tone:
                        item.status === 'available'
                          ? ('destructive' as const)
                          : ('success' as const),
                      pending: opening,
                      onSelect: () => void open('lifecycle'),
                    },
                  ]
                : []),
            ]
          : []),
        ...(item && context.can('audit.read')
          ? [
              {
                id: 'audit',
                kind: 'link' as const,
                label: 'Lịch sử thao tác',
                shortLabel: 'Lịch sử',
                icon: <History aria-hidden="true" />,
                to: auditEntry(
                  propertyId,
                  'Room',
                  id,
                  location.pathname + location.search,
                ),
              },
            ]
          : []),
      ]}
    >
      {context.status === 'ready' && !context.can('property.read') ? (
        <ForbiddenState />
      ) : (
        <QueryState
          pending={!item && (query.isPending || context.status === 'loading')}
          error={context.error ?? query.error}
          retry={() => void query.refetch()}
        />
      )}
      {item && !query.isError && context.can('property.read') && (
        <div className="space-y-section">
          <HierarchyDetailSection title="Thông tin phòng">
            <dl className="divide-y">
              <HierarchyFact label="Mã phòng">{item.code}</HierarchyFact>
              <HierarchyFact label="Loại phòng">{item.typeLabel}</HierarchyFact>
              <HierarchyFact label="Vị trí">
                {item.buildingId ? (
                  <>
                    <Link
                      className="text-primary underline"
                      to={buildingHref(propertyId, item.buildingId)}
                    >
                      {item.buildingName ?? 'Tòa nhà'}
                    </Link>
                    {item.floorId && (
                      <>
                        {' '}
                        ·{' '}
                        <Link
                          className="text-primary underline"
                          to={floorHref(
                            propertyId,
                            item.buildingId,
                            item.floorId,
                          )}
                        >
                          {item.floorName ?? 'Tầng'}
                        </Link>
                      </>
                    )}
                  </>
                ) : (
                  'Trực thuộc khu trọ'
                )}
              </HierarchyFact>
              <HierarchyFact label="Diện tích">
                {item.area ? `${item.area} m²` : 'Chưa thiết lập'}
              </HierarchyFact>
              <HierarchyFact label="Giá thuê">
                {roomMoney(item.currentRentalAmount)}
              </HierarchyFact>
              <HierarchyFact label="Sức chứa">{item.capacity}</HierarchyFact>
              <HierarchyFact label="Người ở">
                {item.currentOccupantCount ?? 'Chưa có dữ liệu'}
              </HierarchyFact>
              <HierarchyFact label="Trạng thái">
                <RoomStatus status={item.status} />
              </HierarchyFact>
            </dl>
          </HierarchyDetailSection>
          <p>Thông tin người ở, hợp đồng và đồng hồ chưa được kết nối.</p>
        </div>
      )}
      {mode && snapshot && (
        <RoomForm
          propertyId={propertyId}
          initial={snapshot}
          mode={mode}
          close={() => setMode(null)}
        />
      )}
    </PageShell>
  );
};

export const RoomCreate = ({ propertyId }: { propertyId: string }) => (
  <PageShell
    title="Tạo phòng"
    breadcrumbs={[
      { label: 'BHMS', href: '/app' },
      { label: 'Phòng', href: roomsHref(propertyId) },
      { label: 'Tạo phòng' },
    ]}
    actions={[backToListAction(roomsHref(propertyId))]}
  >
    <RoomForm propertyId={propertyId} mode="create" />
  </PageShell>
);
