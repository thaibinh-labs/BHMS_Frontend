import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronDown, ChevronRight } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { buildingsApi } from '@/features/properties/api/building-queries';
import type { Building } from '@/features/properties/api/hierarchy-contracts';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { buildingHref } from '@/features/properties/navigation/property-links';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

import type { Create, Search } from '../structure-types';

import { StructureBuildingContents } from './structure-building-contents';

export const StructureBuildingAccordion = ({
  propertyId,
  id,
  item,
  search,
  create,
  ready,
}: {
  propertyId: string;
  id: string;
  item?: Building;
  search: Search;
  create: (value: Create) => void;
  ready: (id: string, value: boolean) => void;
}) => {
  const t = useTranslate();
  const context = usePropertyContext();
  const { actor } = useSession();
  const location = useLocation();

  const panelId = React.useId();
  const triggerId = React.useId();

  const expanded = search.branches.some(
    (branch) => branch.buildingId === id && branch.open,
  );

  const building = useQuery({
    queryKey: propertyKeys.building(actor, propertyId, id),
    queryFn: ({ signal }) => buildingsApi.detail(propertyId, id, signal),
    enabled:
      expanded &&
      search.valid &&
      context.can('property.read') &&
      context.property?.id === propertyId,
  });

  const branchReady = React.useCallback(
    (value: boolean) => ready(id, value),
    [id, ready],
  );

  React.useEffect(() => {
    if (building.isError) ready(id, true);
  }, [building.isError, id, ready]);

  const display = !building.isError && building.data ? building.data : item;

  return (
    <li className="min-w-0 rounded-control border">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-1 p-1">
        <h3 className="min-w-0 flex-1">
          <Button
            id={triggerId}
            data-structure-item
            data-structure-focus={`building-${id}`}
            variant="tertiary"
            className="h-auto min-h-11 w-full justify-start whitespace-normal px-2 text-left text-primary underline-offset-4 hover:underline"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => search.selectBuilding(id)}
          >
            {expanded ? (
              <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
            )}
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">
              {display
                ? `${display.code} · ${display.name}`
                : t('properties:selectedBuilding')}
            </span>
          </Button>
        </h3>
        {display?.status === 'inactive' && (
          <PropertyStatus status={display.status} />
        )}
        {display && (
          <Button asChild variant="link" className="min-h-11 px-2">
            <Link
              data-structure-focus={`building-detail-${id}`}
              aria-label={t('properties:buildingDetailsValue', {
                v0: display.code,
              })}
              to={buildingHref(
                propertyId,
                id,
                location.pathname + location.search,
              )}
            >
              {t('properties:details')}
            </Link>
          </Button>
        )}
      </div>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!expanded}
      >
        {expanded && (
          <div className="min-w-0 border-t pt-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1">
            <QueryState
              pending={building.isPending}
              error={building.error}
              retry={() => void building.refetch()}
            />
            {building.isError && (
              <Button
                action="clearFilters"
                variant="tertiary"
                onClick={() => search.selectBuilding(id)}
              >
                {t('properties:clearBuildingSelection')}
              </Button>
            )}
            {building.data && !building.isError && (
              <StructureBuildingContents
                building={building.data}
                search={search}
                create={create}
                ready={branchReady}
              />
            )}
          </div>
        )}
      </div>
    </li>
  );
};
