import { Link, useLocation } from 'react-router';

import { Button } from '@/components/ui/button';
import {
  scopedRoomsHref,
  structureHref,
  workspaceRoomsHref,
} from '@/features/properties/navigation/property-links';
import type { RoomListScope } from '@/features/properties/navigation/room-list-scope';
import { useTranslate } from '@/lib/i18n/instance';

export const WorkspaceRoomLink = ({
  scope,
  label: providedLabel,
}: {
  scope: RoomListScope;
  label?: string;
}) => {
  const t = useTranslate();

  const label = providedLabel ?? t('properties:viewRooms');

  const location = useLocation();

  const source = location.pathname + location.search;
  const href = workspaceRoomsHref(scope, location.search, source);

  return (
    <Button asChild variant="link" className="min-h-11 px-1">
      <Link to={href ?? scopedRoomsHref(scope, '', source)!}>
        {href ? label : t('properties:clearFiltersAndViewRooms')}
      </Link>
    </Button>
  );
};

export const ScopeWorkspaceLinks = ({
  scope,
}: {
  scope: Extract<
    RoomListScope,
    {
      kind: 'building' | 'floor';
    }
  >;
}) => {
  const t = useTranslate();
  const location = useLocation();

  const source = location.pathname + location.search;
  const rooms = scopedRoomsHref(scope, location.search, source);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-2">
      {rooms ? (
        <Button asChild variant="link" className="min-h-11 px-0">
          <Link to={rooms}>{t('properties:viewRooms')}</Link>
        </Button>
      ) : (
        <>
          <p role="status" className="text-sm">
            {t('properties:roomFiltersAreInvalidOrConflictWithThisLocation')}
          </p>
          <Button asChild variant="link" className="min-h-11 px-0">
            <Link to={scopedRoomsHref(scope, '', source)!}>
              {t('properties:clearFiltersAndViewRoomsHere')}
            </Link>
          </Button>
        </>
      )}
      <Button asChild variant="link" className="min-h-11 px-0">
        <Link
          to={structureHref(
            scope.propertyId,
            scope.buildingId,
            scope.kind === 'building' ? location.search : '',
            scope.kind === 'floor' ? scope.floorId : undefined,
          )}
        >
          {t('properties:manageStructure')}
        </Link>
      </Button>
    </div>
  );
};
