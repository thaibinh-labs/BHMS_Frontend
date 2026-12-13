import { roomFilterKeys } from '@/features/properties/navigation/room-list-scope';
import {
  parseStructureSearch,
  validWorkspaceSearch,
  workspaceSearchKeys,
} from '@/lib/property-workspace-search';
import { reportReturnPath } from '@/lib/report-return';

import { propertyRoot, propertyRouteContext } from './property-route-context';

export const propertyReturnHref = (
  search: string,
  fallback = propertyRoot,
  propertyId?: string,
) => {
  const value = new URLSearchParams(search).get('returnTo');
  if (!value || !value.startsWith('/') || value.startsWith('//'))
    return fallback;
  const report = reportReturnPath(value);
  if (report) return report;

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
                  ...(context.target === 'property-detail'
                    ? workspaceSearchKeys
                    : []),
                ]
              : []),
            ...(context.kind === 'selected' && context.target === 'room-list'
              ? [
                  'buildingId',
                  'floorId',
                  'typeLabel',
                  'availableOnly',
                  'independentOnly',
                ]
              : []),
          ].includes(key),
      )
    )
      return fallback;
    if (context.kind === 'directory' && url.searchParams.has('propertyId'))
      return fallback;
    if (
      context.kind === 'selected' &&
      context.target === 'property-detail' &&
      !validWorkspaceSearch(url.searchParams)
    )
      return fallback;

    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
};

/** Child forms return only to their containing list, with its supported filters. */
export const hierarchyParentReturnHref = (
  search: string,
  parent: string,
  propertyId: string,
) => {
  const candidate = propertyReturnHref(search, parent, propertyId);
  const candidateUrl = new URL(candidate, 'https://bhms.local');
  const parentContext = propertyRouteContext(
    new URL(parent, 'https://bhms.local').pathname,
    new URL(parent, 'https://bhms.local').search,
  );
  if (
    parentContext.kind === 'selected' &&
    parentContext.target === 'building-detail' &&
    candidateUrl.pathname === `${propertyRoot}/${propertyId}` &&
    candidateUrl.searchParams.get('tab') === 'structure' &&
    (candidateUrl.searchParams.get('structureBuildingId') ===
      parentContext.buildingId ||
      parseStructureSearch(
        candidateUrl.searchParams,
      ).input.structureBranches?.some(
        (branch) =>
          branch.buildingId === parentContext.buildingId && branch.open,
      ))
  )
    return candidate;

  return new URL(candidate, 'https://bhms.local').pathname ===
    new URL(parent, 'https://bhms.local').pathname
    ? candidate
    : parent;
};
