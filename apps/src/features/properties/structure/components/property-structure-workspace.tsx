import { Plus } from 'lucide-react';
import * as React from 'react';
import { useLocation } from 'react-router';

import { ForbiddenState, QueryState } from '@/components/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { BuildingCreateDialog } from '@/features/properties/hierarchy/components/building-form';
import { FloorCreateDialog } from '@/features/properties/hierarchy/components/floor-form';
import { RoomForm } from '@/features/properties/rooms/components/room-form';
import { HierarchyFilters } from '@/features/properties/shared/components/hierarchy-filters';
import { restoreHierarchyFocus } from '@/features/properties/shared/components/hierarchy-form-dialog';
import { StructureLoadMore } from '@/features/properties/structure/components/structure-load-more';
import { StructureRoomSection } from '@/features/properties/structure/components/structure-room-section';
import { useStructureBuildings } from '@/features/properties/structure/hooks/use-structure-pages';
import { useStructurePosition } from '@/features/properties/structure/hooks/use-structure-position';
import { useStructureSearch } from '@/features/properties/structure/hooks/use-structure-search';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import type { Create } from '../structure-types';

import { StructureBuildingAccordion } from './structure-building-accordion';

export const PropertyStructureWorkspace = ({
  propertyId,
}: {
  propertyId: string;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const location = useLocation();
  const search = useStructureSearch();

  const [creating, setCreating] = React.useState<Create>();
  const opener = React.useRef<HTMLElement | null>(null);
  const [branchReady, setBranchReady] = React.useState<Record<string, boolean>>(
    {},
  );

  const markReady = React.useCallback(
    (id: string, value: boolean) =>
      setBranchReady((previous) =>
        previous[id] === value ? previous : { ...previous, [id]: value },
      ),
    [],
  );

  const [independentReady, setIndependentReady] = React.useState(false);

  const readable =
    context.can('property.read') && context.property?.id === propertyId;

  const buildings = useStructureBuildings(
    propertyId,
    search.buildings.input,
    readable && search.valid && search.buildings.valid,
  );

  const opened = search.branches.filter((branch) => branch.open);

  const position = useStructurePosition(
    independentReady &&
      buildings.ready &&
      opened.every((branch) => branchReady[branch.buildingId]),
  );

  const create = (value: Create) => {
    opener.current = document.activeElement as HTMLElement;
    setCreating(value);
  };

  const restoreFocus = () => {
    // Restore the opener without moving the preserved scroll position.
    if (opener.current?.isConnected)
      opener.current.focus({ preventScroll: true });
    else restoreHierarchyFocus(opener);
  };

  const returnTo = location.pathname + location.search;
  const rows = buildings.items;
  const pinned = opened.filter(
    (branch) => !rows.some((row) => row.id === branch.buildingId),
  );
  if (!readable && context.status === 'ready') return <ForbiddenState />;

  return (
    <div
      ref={position.root}
      tabIndex={-1}
      aria-label={t('properties:byStructure')}
      role="group"
      className="min-w-0 space-y-5"
      onClickCapture={(event) => {
        if ((event.target as Element).closest('a[href]')) position.capture();
      }}
    >
      {search.malformed ? (
        <Alert variant="warning" className="space-y-2">
          <p>{t('properties:invalidStructureStatus')}</p>
          <Button
            action="clearFilters"
            variant="secondary"
            onClick={search.recover}
          >
            {t('properties:clearInvalidStructureStatus')}
          </Button>
        </Alert>
      ) : !search.valid ? (
        <QueryState pending error={null} retry={() => undefined} />
      ) : (
        <>
          <StructureRoomSection
            onReady={setIndependentReady}
            propertyId={propertyId}
            input={{
              independentOnly: true,
              page: search.input.structureIndependentPage ?? 1,
              pageSize: search.input.structureIndependentPageSize ?? 20,
            }}
            scope={{ kind: 'independent', propertyId }}
            active={context.property?.status === 'active'}
            onCreate={() => create({ kind: 'room' })}
          ></StructureRoomSection>
          <section
            aria-label={t('properties:buildingList')}
            data-structure-collection
            className="min-w-0 space-y-2"
          >
            <h2 className="sr-only">{t('properties:buildingList')}</h2>
            <HierarchyFilters
              label={t('properties:building')}
              filters={search.buildings}
              compact
            >
              {context.can('property.manage') && (
                <Button
                  className="min-h-11"
                  disabled={context.property?.status !== 'active'}
                  onClick={() => create({ kind: 'building' })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {t('properties:addBuilding')}
                </Button>
              )}
            </HierarchyFilters>
            <QueryState
              pending={buildings.isPending}
              error={
                !buildings.data || buildings.blocked ? buildings.error : null
              }
              retry={() => void buildings.refetch()}
            />
            {pinned.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {t('properties:theSelectedBuildingIsOutsideTheCurrentList')}
              </p>
            )}
            {!buildings.blocked && (
              <ul className="min-w-0 space-y-2">
                {[
                  ...pinned.map((branch) => branch.buildingId),
                  ...rows.map((row) => row.id),
                ].map((id) => (
                  <StructureBuildingAccordion
                    key={id}
                    id={id}
                    propertyId={propertyId}
                    item={rows.find((row) => row.id === id)}
                    search={search}
                    create={create}
                    ready={markReady}
                  />
                ))}
              </ul>
            )}
            {buildings.ready && !rows.length && !buildings.error && (
              <p className="text-sm text-muted-foreground">
                {search.buildings.input.search || search.buildings.input.status
                  ? t('properties:noMatchingBuildings')
                  : t('properties:noBuildingsYet')}
              </p>
            )}
            {buildings.error &&
              buildings.data &&
              !buildings.isFetchNextPageError &&
              !buildings.isFetchPreviousPageError &&
              !buildings.blocked && (
                <QueryState
                  pending={false}
                  error={buildings.error}
                  retry={() => void buildings.refetch()}
                  notificationOnly
                />
              )}
            <StructureLoadMore
              query={buildings}
              label={t('properties:building')}
            />
          </section>
        </>
      )}
      {creating?.kind === 'building' && (
        <BuildingCreateDialog
          propertyId={propertyId}
          close={() => setCreating(undefined)}
          restoreFocus={restoreFocus}
        />
      )}
      {creating?.kind === 'floor' && (
        <FloorCreateDialog
          propertyId={propertyId}
          buildingId={creating.buildingId}
          close={() => setCreating(undefined)}
          restoreFocus={restoreFocus}
        />
      )}
      {creating?.kind === 'room' && (
        <RoomForm
          propertyId={propertyId}
          mode="create"
          afterCreate="workspace"
          initialLocation={{
            buildingId: creating.buildingId,
            floorId: creating.floorId,
          }}
          returnTo={returnTo}
          close={() => setCreating(undefined)}
          restoreFocus={restoreFocus}
        />
      )}
    </div>
  );
};
