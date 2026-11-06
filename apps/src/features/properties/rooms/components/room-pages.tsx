import { useQuery } from '@tanstack/react-query';
import { CirclePause, CirclePlay, History, Pencil } from 'lucide-react';
import { Navigate, useLocation } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { auditEntry } from '@/config/audit-entry';
import { roomsApi } from '@/features/properties/api/room-queries';
import {
  legacyRoomListHref,
  propertyHref,
  roomsHref,
} from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { RoomDetailContent } from '@/features/properties/rooms/components/room-detail-content';
import { RoomForm } from '@/features/properties/rooms/components/room-form';
import { useRoomEditorEntry } from '@/features/properties/rooms/hooks/use-room-editor-entry';
import { usePropertyContext } from '@/lib/property-context';
import { hierarchyKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';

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
  const entry = useRoomEditorEntry(propertyId, id);
  const { opening, open } = entry;
  const query = useQuery({
    queryKey: hierarchyKeys.room(actor, propertyId, id),
    queryFn: ({ signal }) => roomsApi.detail(propertyId, id, signal),
    enabled: context.can('property.read'),
  });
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
          <RoomDetailContent item={item} />
        </div>
      )}
      {entry.editor && (
        <RoomForm
          propertyId={propertyId}
          initial={entry.editor.snapshot}
          mode={entry.editor.mode}
          close={entry.close}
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
