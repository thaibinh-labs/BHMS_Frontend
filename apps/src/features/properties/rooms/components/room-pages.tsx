import { useQuery } from '@tanstack/react-query';
import { CirclePause, CirclePlay, History, Pencil } from 'lucide-react';
import { Navigate, useLocation } from 'react-router';

import { PageShell, backToListAction } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { auditEntry } from '@/config/audit-entry';
import { propertyKeys } from '@/features/properties/api/property-keys';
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
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const RoomList = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();
  const location = useLocation();

  const target = legacyRoomListHref(propertyId, location.search);

  return target ? (
    <Navigate replace to={target} />
  ) : (
    <PageShell
      title={t('common:rooms')}
      actions={[backToListAction(roomsHref(propertyId), t)]}
    >
      <EmptyState
        title={t('properties:invalidRoomFilters')}
        description={t('properties:returnToThePropertyToChooseFiltersAgain')}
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
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const entry = useRoomEditorEntry(propertyId, id);

  const { opening, open } = entry;

  const query = useQuery({
    queryKey: propertyKeys.room(actor, propertyId, id),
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
      title={
        item
          ? t('properties:roomValue', { v0: item.code })
          : t('common:roomDetails')
      }
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:propertiesAndRooms'), href: '/app/properties' },
        {
          label: context.property?.name ?? t('common:property'),
          href: propertyHref(propertyId),
        },
        { label: t('common:rooms'), href: roomsHref(propertyId) },
        { label: item?.code ?? t('properties:details') },
      ]}
      actions={[
        backToListAction(back, t),
        ...(item && !query.isError && context.can('property.manage')
          ? [
              {
                id: 'edit',
                kind: 'command' as const,
                label: t('properties:editRoom'),
                shortLabel: t('common:edit'),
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
                          ? t('common:inactive')
                          : t('common:reactivate'),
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
                label: t('common:activityHistory'),
                shortLabel: t('common:history'),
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

export const RoomCreate = ({ propertyId }: { propertyId: string }) => {
  const t = useTranslate();

  return (
    <PageShell
      title={t('common:createRoom')}
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: t('common:rooms'), href: roomsHref(propertyId) },
        { label: t('common:createRoom') },
      ]}
      actions={[backToListAction(roomsHref(propertyId), t)]}
    >
      <RoomForm propertyId={propertyId} mode="create" />
    </PageShell>
  );
};
