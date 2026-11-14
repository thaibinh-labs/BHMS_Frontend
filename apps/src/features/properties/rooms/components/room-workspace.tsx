import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTablePagination } from '@/components/data-display';
import { PageContent } from '@/components/layouts';
import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { roomsApi } from '@/features/properties/api/room-queries';
import type { RoomListScope } from '@/features/properties/navigation/room-list-scope';
import { RoomFilters } from '@/features/properties/rooms/components/room-filters';
import { RoomForm } from '@/features/properties/rooms/components/room-form';
import { RoomPreviewDrawer } from '@/features/properties/rooms/components/room-preview-drawer';
import { RoomResults } from '@/features/properties/rooms/components/room-results';
import { useRoomFilters } from '@/features/properties/rooms/hooks/use-room-filters';
import { useRoomPosition } from '@/features/properties/rooms/hooks/use-room-position';
import { useRoomPreview } from '@/features/properties/rooms/hooks/use-room-preview';
import { HierarchyDetailSection } from '@/features/properties/shared/components/hierarchy-detail-presentation';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useRoomLocations } from '@/features/properties/shared/hooks/use-room-locations';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const RoomWorkspace = ({
  scope,
  canCreate = true,
}: {
  scope: Exclude<
    RoomListScope,
    {
      kind: 'independent';
    }
  >;
  canCreate?: boolean;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();
  const filters = useRoomFilters(scope);
  const locations = useRoomLocations(
    scope.propertyId,
    filters.input.buildingId ?? '',
    { floorId: filters.input.floorId },
  );

  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);

  const query = useQuery({
    queryKey: propertyKeys.rooms(actor, scope.propertyId, filters.input),
    queryFn: ({ signal }) =>
      roomsApi.list(scope.propertyId, filters.input, signal),
    enabled: context.can('property.read') && filters.valid,
  });

  const title =
    scope.kind === 'property'
      ? t('properties:roomsInProperty')
      : scope.kind === 'building'
        ? t('properties:roomsInBuilding')
        : t('properties:roomsOnFloor');
  const returnTo = location.pathname + location.search;
  const page = filters.input.page ?? 1;
  const pageSize = filters.input.pageSize ?? 20;

  const preview = useRoomPreview(filters.previewParams);

  React.useEffect(() => {
    if (preview.present) setCreating(false);
  }, [preview.present]);

  const position = useRoomPosition(
    filters.valid &&
      Boolean(query.data) &&
      !query.isError &&
      !query.isFetching &&
      !preview.present,
  );

  const branchReady =
    (!filters.input.buildingId ||
      (Boolean(locations.building.data) &&
        !locations.building.isError &&
        locations.building.data?.status === 'active')) &&
    (!filters.input.floorId ||
      (Boolean(filters.input.buildingId) &&
        Boolean(locations.floor.data) &&
        !locations.floor.isError &&
        locations.floor.data?.status === 'active'));

  return (
    <div ref={position.root} className="min-w-0 space-y-4">
      <HierarchyDetailSection
        title={title}
        actions={
          canCreate &&
          context.can('property.manage') &&
          context.property?.status === 'active'
            ? [
                {
                  ...hierarchyCreateAction(
                    'create-room',
                    t('common:createRoom'),
                    () => {
                      opener.current = document.activeElement as HTMLElement;
                      setCreating(true);
                    },
                    t,
                  ),
                  disabledReason:
                    !filters.valid || !branchReady
                      ? t(
                          'properties:theSelectedLocationMustBeValidAndActiveToCreate',
                        )
                      : undefined,
                },
              ]
            : []
        }
      >
        <PageContent
          className="space-y-3"
          toolbar={
            <RoomFilters
              scope={scope}
              filters={filters}
              locations={locations}
            />
          }
          pagination={
            filters.valid &&
            query.data &&
            !query.isError &&
            query.data.items.length > 0 ? (
              <DataTablePagination
                currentPage={page}
                totalPages={Math.max(
                  1,
                  Math.ceil(query.data.totalCount / pageSize),
                )}
                onPageChange={(next) => filters.update('page', String(next))}
              />
            ) : undefined
          }
        >
          <h3 tabIndex={-1} data-room-results-heading className="sr-only">
            {t('properties:roomResults')}
          </h3>
          {((locations.building.isError && filters.input.buildingId) ||
            (locations.floor.isError &&
              filters.input.floorId &&
              filters.input.buildingId)) && (
            <div role="status" className="text-sm">
              <p>
                {t(
                  'properties:couldNotLoadLocationInformationTheListStillUsesThe',
                )}
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  void locations.building.refetch();
                  if (filters.input.floorId) void locations.floor.refetch();
                }}
              >
                {t('properties:reloadLocation')}
              </Button>
            </div>
          )}
          {context.can('property.read') &&
            filters.valid &&
            query.data &&
            !query.isError && (
              <p role="status" className="text-sm">
                {t('properties:matchingRoomsCount', {
                  v0: query.data.totalCount,
                })}
              </p>
            )}
          {!context.can('property.read') && context.status === 'ready' ? (
            <ForbiddenState />
          ) : !filters.valid ? (
            <EmptyState
              title={t('properties:invalidRoomFilters')}
              description={t(
                'properties:clearRoomFiltersToContinueInTheCurrentScope',
              )}
            />
          ) : (
            <QueryState
              pending={
                context.status === 'loading' ||
                (context.can('property.read') && query.isPending)
              }
              error={context.error ?? query.error}
              retry={() => void query.refetch()}
            />
          )}
          {query.isFetching && !query.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              {t('properties:updatingRoomList')}
            </p>
          )}
          {context.can('property.read') &&
            filters.valid &&
            query.data &&
            !query.isError &&
            (query.data.items.length ? (
              <RoomResults
                items={query.data.items}
                propertyId={scope.propertyId}
                returnTo={returnTo}
                onPreview={(id) => {
                  position.capture(id, true);
                  preview.open(id);
                }}
              />
            ) : (
              <EmptyState
                title={
                  page > 1
                    ? t('properties:noRoomsOnThisPage')
                    : filters.active
                      ? t('properties:noMatchingRooms')
                      : t('properties:noRoomsYet')
                }
                description={t(
                  'properties:onlyRoomsInTheCurrentScopeAreDisplayedAdjustFilters',
                )}
              />
            ))}
          {filters.valid &&
            !query.isError &&
            query.data?.items.length === 0 &&
            page > 1 && (
              <Button
                variant="secondary"
                onClick={() => filters.update('page', '1')}
              >
                {t('common:goToFirstPage')}
              </Button>
            )}
        </PageContent>
        {creating && !preview.present && (
          <RoomForm
            propertyId={scope.propertyId}
            mode="create"
            afterCreate="workspace"
            allowCreateAnother
            returnTo={returnTo}
            initialLocation={{
              buildingId: filters.input.buildingId,
              floorId: filters.input.floorId,
            }}
            close={() => setCreating(false)}
            restoreFocus={() => restoreHierarchyFocus(opener)}
          />
        )}
      </HierarchyDetailSection>
      {preview.present && (
        <RoomPreviewDrawer
          key={`${actor?.id}:${actor?.accessVersion}:${scope.propertyId}:${preview.id ?? 'invalid'}`}
          propertyId={scope.propertyId}
          id={preview.id}
          valid={preview.valid}
          close={preview.close}
          background={preview.background}
          restoreFocus={position.restore}
        />
      )}
    </div>
  );
};
