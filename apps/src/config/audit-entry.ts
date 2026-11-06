import { workspaceSearchKeys } from '@/lib/property-workspace-search';

import { auditHref, auditReturnTo } from './audit-navigation';

const sourceHref = (source: string | undefined, propertyId: string | null) => {
  if (!source) return undefined;
  // Detail routes may carry their own return chain. Retain only local context.
  const raw = auditReturnTo(source, propertyId);
  if (raw) return raw;
  if (
    !source.startsWith('/') ||
    source.startsWith('//') ||
    source.includes('\\') ||
    source.includes('#') ||
    Array.from(source).some((char) => char.charCodeAt(0) <= 32)
  )
    return undefined;
  const url = new URL(source, 'https://bhms.local');
  const params = new URLSearchParams();
  const workspace = /^\/app\/properties\/[^/]+$/.test(url.pathname);

  for (const key of [
    'propertyId',
    'scope',
    'tab',
    ...(workspace ? workspaceSearchKeys : []),
  ].filter((key, index, keys) => keys.indexOf(key) === index)) {
    const values = url.searchParams.getAll(key);
    if (values.length > 1) return undefined;
    if (values.length) params.set(key, values[0]);
  }

  return auditReturnTo(`${url.pathname}?${params}`, propertyId);
};

/** Neutral route construction; feature consumers retain current authority checks. */
export const auditEntry = (
  propertyId: string | null,
  resourceType?: string,
  resourceId?: string,
  returnTo?: string,
) =>
  auditHref({
    propertyId,
    range: resourceType && resourceId ? 'history' : 'recent',
    filters: resourceType && resourceId ? { resourceType, resourceId } : {},
    returnTo: sourceHref(returnTo, propertyId),
  });
