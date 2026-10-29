import { uuidSchema } from '@/lib/api-contracts';

import { parseRoomListFilters, roomFilterKeys } from './room-list-scope';

export const propertyRoot = '/app/properties';
export const propertyHref = (id: string, returnTo?: string) => {
  const params = new URLSearchParams({ propertyId: id });
  if (returnTo) params.set('returnTo', returnTo);
  return `${propertyRoot}/${id}?${params}`;
};

type SelectedPropertyTarget =
  | { target: 'property-detail' }
  | { target: 'room-list' | 'room-create' }
  | { target: 'room-detail'; roomId: string }
  | { target: 'building-create' }
  | { target: 'building-detail'; buildingId: string }
  | { target: 'floor-create'; buildingId: string }
  | { target: 'floor-detail'; buildingId: string; floorId: string };

export type PropertyRouteContext =
  | { kind: 'other' | 'directory' | 'create' | 'invalid' }
  | ({
      kind: 'selected';
      propertyId: string;
      canonical: boolean;
    } & SelectedPropertyTarget);

/** Path identity is authoritative. An explicit contradictory scope is never repaired. */
export const propertyRouteContext = (
  pathname: string,
  search: string,
): PropertyRouteContext => {
  if (!/^\/app\/properties(?:\/|$)/.test(pathname))
    return { kind: 'other' } as const;
  const segments = pathname
    .replace(/\/$/, '')
    .slice(propertyRoot.length)
    .split('/')
    .filter(Boolean);
  if (!segments.length) return { kind: 'directory' } as const;
  if (segments.length === 1 && segments[0] === 'new')
    return { kind: 'create' } as const;
  const [propertyId, buildingSegment, buildingId, floorSegment, floorId] =
    segments;
  const valid =
    uuidSchema.safeParse(propertyId).success &&
    (segments.length === 1 ||
      (buildingSegment === 'buildings' &&
        segments.length === 3 &&
        (buildingId === 'new' || uuidSchema.safeParse(buildingId).success)) ||
      (buildingSegment === 'buildings' &&
        uuidSchema.safeParse(buildingId).success &&
        floorSegment === 'floors' &&
        segments.length === 5 &&
        (floorId === 'new' || uuidSchema.safeParse(floorId).success)) ||
      (buildingSegment === 'rooms' &&
        (segments.length === 2 ||
          (segments.length === 3 &&
            (buildingId === 'new' ||
              uuidSchema.safeParse(buildingId).success)))));
  const params = new URLSearchParams(search);
  const roomList = buildingSegment === 'rooms' && segments.length === 2;
  if (
    !valid ||
    (params.has('tab') &&
      (segments.length !== 1 ||
        params.getAll('tab').length !== 1 ||
        !['rooms', 'structure'].includes(params.get('tab')!))) ||
    params.has('scope') ||
    (!roomList && (params.has('buildingId') || params.has('floorId'))) ||
    (params.has('propertyId') &&
      (params.getAll('propertyId').length !== 1 ||
        params.get('propertyId') !== propertyId))
  )
    return { kind: 'invalid' } as const;
  const selected = {
    kind: 'selected',
    propertyId,
    canonical: params.has('propertyId'),
  } as const;
  if (segments.length === 1) return { ...selected, target: 'property-detail' };
  if (buildingSegment === 'rooms') {
    if (segments.length === 2) return { ...selected, target: 'room-list' };
    return buildingId === 'new'
      ? { ...selected, target: 'room-create' }
      : { ...selected, target: 'room-detail', roomId: buildingId };
  }
  if (segments.length === 3)
    return buildingId === 'new'
      ? { ...selected, target: 'building-create' }
      : { ...selected, target: 'building-detail', buildingId };
  return floorId === 'new'
    ? { ...selected, target: 'floor-create', buildingId }
    : { ...selected, target: 'floor-detail', buildingId, floorId };
};

export const propertyReturnHref = (
  search: string,
  fallback = propertyRoot,
  propertyId?: string,
) => {
  const value = new URLSearchParams(search).get('returnTo');
  if (!value || !value.startsWith('/') || value.startsWith('//'))
    return fallback;
  try {
    const url = new URL(value, 'https://bhms.local');
    const context = propertyRouteContext(url.pathname, url.search);
    if (
      url.origin !== 'https://bhms.local' ||
      url.hash ||
      context.kind === 'invalid' ||
      context.kind === 'other' ||
      context.kind === 'create'
    )
      return fallback;
    if (
      context.kind === 'selected' &&
      propertyId &&
      context.propertyId !== propertyId
    )
      return fallback;
    if (
      [...url.searchParams.keys()].some(
        (key) =>
          ![
            'propertyId',
            'q',
            'status',
            'page',
            'pageSize',
            'returnTo',
            ...(context.kind === 'selected' &&
            ['property-detail', 'building-detail', 'floor-detail'].includes(
              context.target,
            )
              ? [
                  ...Object.values(roomFilterKeys),
                  ...(context.target === 'property-detail' ? ['tab'] : []),
                ]
              : []),
            ...(context.kind === 'selected' && context.target === 'room-list'
              ? ['buildingId', 'floorId', 'typeLabel', 'availableOnly']
              : []),
          ].includes(key),
      )
    )
      return fallback;
    if (context.kind === 'directory' && url.searchParams.has('propertyId'))
      return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};

export const roomsHref = (propertyId: string) =>
  `${propertyRoot}/${propertyId}?${new URLSearchParams({ propertyId, tab: 'rooms' })}`;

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

/** Child forms return only to their containing list, with its supported filters. */
export const hierarchyParentReturnHref = (
  search: string,
  parent: string,
  propertyId: string,
) => {
  const candidate = propertyReturnHref(search, parent, propertyId);
  return new URL(candidate, 'https://bhms.local').pathname ===
    new URL(parent, 'https://bhms.local').pathname
    ? candidate
    : parent;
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
