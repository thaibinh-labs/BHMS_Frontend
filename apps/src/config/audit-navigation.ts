import { z } from 'zod';

import {
  auditFiltersSchema,
  auditIdSchema,
  type AuditFilters,
} from '@/lib/audit-search';
import {
  validWorkspaceSearch,
  workspaceSearchKeys,
} from '@/lib/property-workspace-search';

export type AuditLocation = {
  propertyId: string | null;
  filters: AuditFilters;
  range: 'recent' | 'custom' | 'history';
  eventId?: string;
  returnTo?: string;
};

const owned = [
  'propertyId',
  'scope',
  'actorId',
  'actorKind',
  'action',
  'resourceType',
  'resourceId',
  'outcome',
  'reasonCode',
  'workflowReference',
  'fromUtc',
  'toUtc',
  'limit',
  'range',
  'eventId',
  'returnTo',
];

/** Return links are restricted to existing detail routes and never accept another return chain. */
export const auditReturnTo = (
  value: string | undefined,
  propertyId: string | null,
) => {
  if (
    !value?.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    Array.from(value).some((char) => char.charCodeAt(0) <= 32)
  )
    return undefined;

  try {
    const url = new URL(value, 'https://bhms.local');
    if (
      url.origin !== 'https://bhms.local' ||
      url.hash ||
      url.searchParams.has('returnTo')
    )
      return undefined;
    const hierarchy = url.pathname.match(
      /^\/app\/properties\/([^/]+)(?:\/buildings\/([^/]+)(?:\/floors\/([^/]+))?)?$/,
    );
    const room = url.pathname.match(
      /^\/app\/properties\/([^/]+)\/rooms\/([^/]+)$/,
    );
    const user = url.pathname.match(/^\/app\/users\/([^/]+)$/);
    const role = url.pathname.match(/^\/app\/access\/roles\/([^/]+)$/);
    if (room) {
      if (
        propertyId !== room[1] ||
        !room.slice(1).every((id) => auditIdSchema.safeParse(id).success)
      )
        return undefined;
    } else if (hierarchy) {
      if (
        propertyId !== hierarchy[1] ||
        !hierarchy
          .slice(1)
          .filter(Boolean)
          .every((id) => auditIdSchema.safeParse(id).success)
      )
        return undefined;
    } else if (user) {
      if (propertyId !== null || !auditIdSchema.safeParse(user[1]).success)
        return undefined;
    } else if (!role || !auditIdSchema.safeParse(role[1]).success)
      return undefined;
    if (
      [...url.searchParams.keys()].some(
        (key) =>
          ![
            'propertyId',
            'scope',
            'tab',
            ...(hierarchy && !hierarchy[2] ? workspaceSearchKeys : []),
          ].includes(key),
      )
    )
      return undefined;
    if (hierarchy && !hierarchy[2] && !validWorkspaceSearch(url.searchParams))
      return undefined;
    if (
      [...url.searchParams.keys()].some(
        (key) => url.searchParams.getAll(key).length !== 1,
      )
    )
      return undefined;
    const selected = url.searchParams.get('propertyId');
    const scope = url.searchParams.get('scope');
    if (
      propertyId
        ? selected !== propertyId || scope !== null
        : selected !== null || (scope !== null && scope !== 'all')
    )
      return undefined;

    return url.pathname + url.search;
  } catch {
    return undefined;
  }
};

/** Parsing validates location intent; session/context guards still decide authorization. */
export const parseAuditLocation = (search: string): AuditLocation => {
  const params = new URLSearchParams(search);
  if (
    owned.some((key) => params.getAll(key).length > 1) ||
    params.has('cursor')
  )
    throw new Error('Invalid Audit location.');
  const propertyId = params.has('propertyId')
    ? auditIdSchema.parse(params.get('propertyId'))
    : null;
  if (params.has('scope') && (params.get('scope') !== 'all' || propertyId))
    throw new Error('Invalid Audit scope.');
  const input = Object.fromEntries(
    [...params].filter(
      ([key]) =>
        owned.includes(key) &&
        !['scope', 'range', 'eventId', 'returnTo'].includes(key),
    ),
  );
  const filters = auditFiltersSchema.parse({
    ...input,
    ...(params.has('limit')
      ? {
          limit: /^\d+$/.test(params.get('limit')!)
            ? Number(params.get('limit'))
            : NaN,
        }
      : {}),
  });
  const range = z
    .enum(['recent', 'custom', 'history'])
    .parse(params.get('range') ?? (filters.fromUtc ? 'custom' : 'recent'));
  if (
    (range === 'custom') !== Boolean(filters.fromUtc) ||
    (range === 'history' && !filters.resourceId && !filters.workflowReference)
  )
    throw new Error('Invalid Audit date range.');

  return {
    propertyId,
    filters,
    range,
    eventId: params.has('eventId')
      ? auditIdSchema.parse(params.get('eventId'))
      : undefined,
    returnTo: auditReturnTo(params.get('returnTo') ?? undefined, propertyId),
  };
};

export const auditHref = (location: AuditLocation) => {
  const filters = auditFiltersSchema.parse(location.filters);
  if (location.propertyId !== null) auditIdSchema.parse(location.propertyId);
  if (
    filters.propertyId !== undefined &&
    filters.propertyId !== location.propertyId
  )
    throw new Error('Conflicting Audit Property.');
  const params = new URLSearchParams(
    location.propertyId
      ? { propertyId: location.propertyId }
      : { scope: 'all' },
  );
  for (const [key, value] of Object.entries(filters))
    if (value !== undefined && key !== 'propertyId')
      params.set(key, String(value));
  params.set('range', location.range);
  if (location.eventId) auditIdSchema.parse(location.eventId);
  const back = auditReturnTo(location.returnTo, location.propertyId);
  if (back) params.set('returnTo', back);
  parseAuditLocation(params.toString());

  return `/app/audit${location.eventId ? `/${location.eventId}` : ''}?${params}`;
};

/** Exact targets otherwise trigger full-history server defaults, even in recent mode. */
export const auditLocationFilters = (
  location: AuditLocation,
  now: Date = new Date(),
): AuditFilters => {
  const validated = parseAuditLocation(auditHref(location).split('?')[1]);
  const filters = validated.filters;
  if (
    validated.range !== 'recent' ||
    (!filters.resourceId && !filters.workflowReference)
  )
    return filters;

  return {
    ...filters,
    fromUtc: new Date(now.getTime() - 7 * 86400000).toISOString(),
    toUtc: now.toISOString(),
  };
};
