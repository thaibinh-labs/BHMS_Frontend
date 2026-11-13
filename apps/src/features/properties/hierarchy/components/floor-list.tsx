import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { useLocation } from 'react-router';

import { DataTable, TablePrimaryLink } from '@/components/data-display';
import { EmptyState, QueryState } from '@/components/states';
import { getFloors } from '@/features/properties/api/floor-queries';
import type {
  Building,
  Floor,
} from '@/features/properties/api/hierarchy-contracts';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { FloorCreateDialog } from '@/features/properties/hierarchy/components/floor-form';
import { floorHref } from '@/features/properties/navigation/property-links';
import {
  HierarchyDetailLink,
  HierarchyDetailSection,
} from '@/features/properties/shared/components/hierarchy-detail-presentation';
import { HierarchyFilters } from '@/features/properties/shared/components/hierarchy-filters';
import {
  hierarchyCreateAction,
  restoreHierarchyFocus,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { PropertyStatus } from '@/features/properties/shared/components/property-status';
import { useHierarchyFilters } from '@/features/properties/shared/hooks/use-hierarchy-filters';
import type { HierarchyFilterModel } from '@/features/properties/shared/lib/control-models';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const FloorListContent = ({
  building,
  readFailed = false,
  filters,
}: {
  building: Building;
  readFailed?: boolean;
  filters: HierarchyFilterModel;
}) => {
  const t = useTranslate();
  const { actor } = useSession();

  const [creating, setCreating] = React.useState(false);
  const opener = React.useRef<HTMLElement | null>(null);

  const context = usePropertyContext();
  const location = useLocation();

  const query = useQuery({
    queryKey: propertyKeys.floors(
      actor,
      building.propertyId,
      building.id,
      filters.input,
    ),
    queryFn: ({ signal }) =>
      getFloors(building.propertyId, building.id, filters.input, signal),
    enabled: context.can('property.read') && filters.valid,
  });

  const returnTo = `${location.pathname}${location.search}`;

  const getFloorHref = (item: Floor) =>
    floorHref(building.propertyId, building.id, item.id, returnTo);

  return (
    <>
      {!readFailed && (
        <HierarchyDetailSection
          title={t('common:floor')}
          actions={
            context.can('property.manage') &&
            context.property?.status === 'active' &&
            building.status === 'active'
              ? [
                  hierarchyCreateAction(
                    'create-floor',
                    t('common:createFloor'),
                    () => {
                      opener.current = document.activeElement as HTMLElement;
                      setCreating(true);
                    },
                    t,
                  ),
                ]
              : []
          }
        >
          <div className="space-y-4">
            <HierarchyFilters filters={filters} label={t('properties:floor')} />
            {!filters.valid ? (
              <EmptyState
                title={t('properties:invalidFilters')}
                description={t(
                  'properties:clearFiltersToViewFloorsInThisBuilding',
                )}
              />
            ) : (
              <QueryState
                pending={query.isPending && context.status === 'ready'}
                error={query.error}
                retry={() => void query.refetch()}
              />
            )}
            {filters.valid &&
              query.data &&
              !query.isError &&
              (query.data.items.length ? (
                <DataTable
                  label={t('properties:floorList')}
                  data={query.data.items}
                  getRowId={(item) => item.id}
                  rowActions={(item) => (
                    <div className="flex flex-wrap justify-end gap-2">
                      <HierarchyDetailLink
                        to={getFloorHref(item)}
                        label={t('properties:floorValueValue', {
                          v0: item.code,
                          v1: item.name,
                        })}
                      />
                    </div>
                  )}
                  columns={[
                    {
                      id: 'name',
                      header: t('common:floor'),
                      cell: (item) => (
                        <TablePrimaryLink href={getFloorHref(item)}>
                          {item.code} · {item.name}
                        </TablePrimaryLink>
                      ),
                    },
                    {
                      id: 'status',
                      header: t('common:status'),
                      cell: (item) => <PropertyStatus status={item.status} />,
                    },
                    {
                      id: 'displayOrder',
                      header: t('common:displayOrder'),
                      cell: (item) =>
                        item.displayOrder ?? t('properties:notConfigured'),
                    },
                  ]}
                  pagination={{
                    page: filters.input.page,
                    pageSize: filters.input.pageSize,
                    totalRecords: query.data.totalCount,
                    totalPages: Math.max(
                      1,
                      Math.ceil(query.data.totalCount / filters.input.pageSize),
                    ),
                  }}
                  onPageChange={(page) => filters.update('page', String(page))}
                />
              ) : (
                <EmptyState
                  title={
                    filters.input.page > 1
                      ? t('common:noDataOnThisPage')
                      : filters.input.search || filters.input.status
                        ? t('properties:noMatchingFloors')
                        : t('properties:noFloorsYet')
                  }
                  description={t(
                    'properties:floorsAreOptionalCreateFloorsWhenThePropertyAndBuilding',
                  )}
                />
              ))}
          </div>
        </HierarchyDetailSection>
      )}
      {creating && (
        <FloorCreateDialog
          propertyId={building.propertyId}
          buildingId={building.id}
          close={() => setCreating(false)}
          restoreFocus={() => restoreHierarchyFocus(opener)}
        />
      )}
    </>
  );
};

export const FloorList = (props: {
  building: Building;
  readFailed?: boolean;
}) => {
  const filters = useHierarchyFilters();

  return <FloorListContent {...props} filters={filters} />;
};
