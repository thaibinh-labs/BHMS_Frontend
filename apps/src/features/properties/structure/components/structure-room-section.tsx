import * as React from 'react';
import { useLocation } from 'react-router';

import { QueryState } from '@/components/states';
import type { RoomListInput } from '@/features/properties/api/room-contracts';
import type { RoomListScope } from '@/features/properties/navigation/room-list-scope';
import { CompactRoomGrid } from '@/features/properties/rooms/components/compact-room-grid';
import { WorkspaceRoomLink } from '@/features/properties/shared/components/scope-workspace-links';
import { StructureLoadMore } from '@/features/properties/structure/components/structure-load-more';
import { useStructureRooms } from '@/features/properties/structure/hooks/use-structure-pages';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

export const StructureRoomSection = ({
  propertyId,
  input,
  scope,
  active,
  onCreate,
  children,
  onReady,
}: {
  propertyId: string;
  input: RoomListInput;
  scope: RoomListScope;
  active: boolean;
  onCreate: () => void;
  children?: React.ReactNode;
  onReady?: (ready: boolean) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const location = useLocation();

  const independent = scope.kind === 'independent';
  const title = independent
    ? t('properties:independentRoom')
    : t('properties:roomsOnFloor');

  const id = React.useId();

  const query = useStructureRooms(propertyId, input);

  React.useEffect(() => {
    onReady?.(query.ready);

    return () => onReady?.(false);
  }, [query.ready, onReady]);

  const manager = context.can('property.manage');
  const allowed = context.can('property.read') && !query.blocked;

  return (
    <section
      aria-labelledby={id}
      data-structure-collection
      className="min-w-0 space-y-3"
    >
      {(independent || React.Children.toArray(children).length > 0) && (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
          {independent && (
            <h2
              id={id}
              className="text-sm font-semibold"
              tabIndex={-1}
              data-structure-heading
            >
              {title}
            </h2>
          )}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {children}
            {independent && (
              <WorkspaceRoomLink
                scope={scope}
                label={t('properties:viewRooms')}
              />
            )}
          </div>
        </div>
      )}
      {!independent && (
        <h3 id={id} className="sr-only">
          {title}
        </h3>
      )}
      <QueryState
        pending={query.isPending}
        error={!query.data || query.blocked ? query.error : null}
        retry={() => void query.refetch()}
      />
      {allowed && (
        <>
          <CompactRoomGrid
            items={query.items}
            returnTo={location.pathname + location.search}
            create={
              manager
                ? {
                    label: independent
                      ? t('properties:addIndependentRoom')
                      : t('properties:addRoom'),
                    focusKey: `create-room-${scope.kind === 'floor' ? scope.floorId : 'independent'}`,
                    disabled: !active,
                    onClick: onCreate,
                    reasonId: !active ? `${id}-reason` : undefined,
                  }
                : undefined
            }
          />
          {query.ready && !query.items.length && !query.error && (
            <p
              className={
                manager && active ? 'sr-only' : 'text-sm text-muted-foreground'
              }
            >
              {independent
                ? t('properties:noIndependentRoomsYet')
                : t('properties:noRoomsOnThisFloorYet')}
            </p>
          )}
          {manager && !active && (
            <p id={`${id}-reason`} className="text-sm text-muted-foreground">
              {t('properties:theLocationMustBeActiveToAddARoom')}
            </p>
          )}
          {query.error &&
            query.data &&
            !query.isFetchNextPageError &&
            !query.isFetchPreviousPageError && (
              <QueryState
                pending={false}
                error={query.error}
                retry={() => void query.refetch()}
                notificationOnly
              />
            )}
          <StructureLoadMore query={query} label={title.toLowerCase()} />
        </>
      )}
    </section>
  );
};
