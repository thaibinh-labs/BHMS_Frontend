import { Plus } from 'lucide-react';
import { Link, useLocation } from 'react-router';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import type { Building } from '@/features/properties/api/hierarchy-contracts';
import { floorHref } from '@/features/properties/navigation/property-links';
import { WorkspaceRoomLink } from '@/features/properties/shared/components/scope-workspace-links';
import { StructureFloorSelector } from '@/features/properties/structure/components/structure-floor-selector';
import { StructureRoomSection } from '@/features/properties/structure/components/structure-room-section';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';

import { useStructureBranch } from '../hooks/use-structure-branch';
import type { Create, Search } from '../structure-types';

export const StructureBuildingContents = ({
  building,
  search,
  create,
  ready,
}: {
  building: Building;
  search: Search;
  create: (value: Create) => void;
  ready: (value: boolean) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const location = useLocation();
  const { input, floorId, filters, floors, floor, active, roomReady } =
    useStructureBranch(building, search, ready);

  const createFloor = context.can('property.manage') ? (
    <Button
      variant="tertiary"
      className="min-h-11"
      disabled={!active}
      onClick={() => create({ kind: 'floor', buildingId: building.id })}
    >
      <Plus aria-hidden="true" className="size-4" />
      {t('properties:addFloor')}
    </Button>
  ) : undefined;
  const panel = floorId ? (
    <>
      <QueryState
        pending={floor.isPending}
        error={floor.error}
        retry={() => void floor.refetch()}
      />
      {floor.isError && (
        <Button
          action="clearFilters"
          variant="tertiary"
          onClick={() => search.selectFloor('', building.id)}
        >
          {t('properties:clearFloorSelection')}
        </Button>
      )}
      {floor.data && !floor.isError && !floors.blocked && (
        <StructureRoomSection
          key={floorId}
          onReady={roomReady}
          propertyId={building.propertyId}
          input={{
            buildingId: building.id,
            floorId,
            page: input.structureRoomPage ?? 1,
            pageSize: input.structureRoomPageSize ?? 20,
          }}
          scope={{
            kind: 'floor',
            propertyId: building.propertyId,
            buildingId: building.id,
            floorId,
          }}
          active={active && floor.data.status === 'active'}
          onCreate={() =>
            create({ kind: 'room', buildingId: building.id, floorId })
          }
        ></StructureRoomSection>
      )}
    </>
  ) : null;

  return (
    <div className="min-w-0 space-y-3 px-2 pb-4 sm:px-3">
      <StructureFloorSelector
        query={floors}
        selected={!floor.isError ? floor.data : undefined}
        selectedId={floorId}
        filters={filters}
        select={(id) => search.selectFloor(id, building.id)}
        createAction={createFloor}
        panel={panel}
      >
        {floor.data && !floor.isError && (
          <Button asChild variant="link" className="min-h-11 px-1">
            <Link
              data-structure-focus={`floor-${floorId}`}
              aria-label={t('properties:floorDetailsValue', {
                v0: floor.data.code,
              })}
              to={floorHref(
                building.propertyId,
                building.id,
                floorId,
                location.pathname + location.search,
              )}
            >
              {t('common:floorDetails')}
            </Link>
          </Button>
        )}
        {floor.data && !floor.isError && (
          <WorkspaceRoomLink
            scope={{
              kind: 'floor',
              propertyId: building.propertyId,
              buildingId: building.id,
              floorId,
            }}
            label={t('properties:viewRooms')}
          />
        )}
      </StructureFloorSelector>
      {!active && context.can('property.manage') && (
        <p className="text-sm text-muted-foreground">
          {t('properties:thePropertyAndBuildingMustBeActiveToAddA')}
        </p>
      )}
    </div>
  );
};
