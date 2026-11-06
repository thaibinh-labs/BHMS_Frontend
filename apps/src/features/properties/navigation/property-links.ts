import {
  parseRoomListFilters,
  roomFilterKeys,
  type RoomListScope,
} from '@/features/properties/navigation/room-list-scope';

import { propertyReturnHref } from './property-return';
import { propertyRoot, propertyRouteContext } from './property-route-context';

export const propertyHref = (id: string, returnTo?: string) => {
  const params = new URLSearchParams({ propertyId: id });
  if (returnTo) params.set('returnTo', returnTo);

  return `${propertyRoot}/${id}?${params}`;
};

export const roomsHref = (propertyId: string) =>
  `${propertyRoot}/${propertyId}?${new URLSearchParams({ propertyId, tab: 'rooms' })}`;

/** Fixed configuration scope wins only after conflicting filters have been rejected. */
export const scopedRoomsHref = (
  scope: RoomListScope,
  search = '',
  returnTo?: string,
): string | null => {
  if (!parseRoomListFilters(search, scope).valid) return null;
  const source = new URLSearchParams(search);
  const params = new URLSearchParams({
    propertyId: scope.propertyId,
    tab: 'rooms',
  });
  Object.values(roomFilterKeys).forEach((key) => {
    if (key !== 'roomPage' && source.has(key))
      params.set(key, source.get(key)!);
  });
  if (params.get('roomIndependentOnly') === 'false')
    params.delete('roomIndependentOnly');
  if (scope.kind === 'independent') params.set('roomIndependentOnly', 'true');
  if (scope.kind === 'building' || scope.kind === 'floor')
    params.set('roomBuildingId', scope.buildingId);
  if (scope.kind === 'floor') params.set('roomFloorId', scope.floorId);

  if (returnTo) {
    const target = new URL(returnTo, 'https://bhms.local');
    if (target.origin !== 'https://bhms.local' || target.hash) return null;
    target.searchParams.delete('returnTo');
    const safe = propertyReturnHref(
      `?${new URLSearchParams({ returnTo: target.pathname + target.search })}`,
      '',
      scope.propertyId,
    );
    if (safe) params.set('returnTo', safe);
  }

  return `${propertyRoot}/${scope.propertyId}?${params}`;
};

export const structureHref = (
  propertyId: string,
  buildingId: string,
  search = '',
  floorId?: string,
) => {
  const source = new URLSearchParams(search);
  const params = new URLSearchParams({
    propertyId,
    tab: 'structure',
    structureBuildingId: buildingId,
  });

  for (const [from, to] of Object.entries({
    q: 'structureFloorQ',
    status: 'structureFloorStatus',
    page: 'structureFloorPage',
    pageSize: 'structureFloorPageSize',
  })) {
    if (source.has(from)) params.set(to, source.get(from)!);
  }

  if (floorId) params.set('structureFloorId', floorId);

  return `${propertyRoot}/${propertyId}?${params}`;
};

/** A deliberate selection in Structure changes location, retaining room criteria. */
export const workspaceRoomsHref = (
  scope: RoomListScope,
  search: string,
  returnTo?: string,
) => {
  if (
    !parseRoomListFilters(search, {
      kind: 'property',
      propertyId: scope.propertyId,
    }).valid
  )
    return null;
  const params = new URLSearchParams(search);
  params.delete('roomBuildingId');
  params.delete('roomFloorId');
  params.delete('roomIndependentOnly');

  return scopedRoomsHref(scope, `?${params}`, returnTo);
};

/** Old list links remain usable, but invalid filters are never silently repaired. */
export const legacyRoomListHref = (
  propertyId: string,
  search: string,
): string | null => {
  const current = new URLSearchParams(search);
  const aliases: Record<string, string> = {
    q: 'roomQ',
    status: 'roomStatus',
    page: 'roomPage',
    pageSize: 'roomPageSize',
    typeLabel: 'roomTypeLabel',
    availableOnly: 'roomAvailableOnly',
    independentOnly: 'roomIndependentOnly',
    buildingId: 'roomBuildingId',
    floorId: 'roomFloorId',
  };
  const target = new URLSearchParams({ propertyId, tab: 'rooms' });
  if (
    propertyRouteContext(`${propertyRoot}/${propertyId}/rooms`, search).kind ===
    'invalid'
  )
    return null;

  for (const [key, value] of current) {
    if (current.getAll(key).length !== 1) return null;
    if (aliases[key]) target.set(aliases[key], value);
    else if (key === 'returnTo') target.set(key, value);
    else if (key !== 'propertyId') return null;
  }

  if (
    !parseRoomListFilters(`?${target}`, { kind: 'property', propertyId }).valid
  )
    return null;

  return `${propertyRoot}/${propertyId}?${target}`;
};

export const roomHref = (
  propertyId: string,
  roomId: string,
  returnTo?: string,
) => {
  const params = new URLSearchParams({ propertyId });
  if (returnTo) params.set('returnTo', returnTo);

  return `${propertyRoot}/${propertyId}/rooms/${roomId}?${params}`;
};

export const buildingHref = (
  propertyId: string,
  id: string,
  returnTo?: string,
) => {
  const params = new URLSearchParams({ propertyId });
  if (returnTo) params.set('returnTo', returnTo);

  return `${propertyRoot}/${propertyId}/buildings/${id}?${params}`;
};

export const floorHref = (
  propertyId: string,
  buildingId: string,
  id: string,
  returnTo?: string,
) => {
  const params = new URLSearchParams({ propertyId });
  if (returnTo) params.set('returnTo', returnTo);

  return `${propertyRoot}/${propertyId}/buildings/${buildingId}/floors/${id}?${params}`;
};
