// @vitest-environment node
import {
  auditHref,
  auditLocationFilters,
  auditReturnTo,
  parseAuditLocation,
} from './audit-navigation';

const propertyId = '10000000-0000-4000-8000-000000000001';
const eventId = '50000000-0000-4000-8000-000000000001';

test('workspace Audit returns retain validated state and reject unsafe or malformed intent', () => {
  const target = `/app/properties/${propertyId}?propertyId=${propertyId}&tab=structure&structureBuildingId=${eventId}&floorQ=Upper&roomStatus=available&roomPage=2`;
  expect(auditReturnTo(target, propertyId)).toBe(target);
  for (const value of [
    `${target}&floorPage=0`,
    `${target}&floorQ=duplicate`,
    `${target}&returnTo=%2Fapp`,
    target.replace('tab=structure', 'tab=unsupported'),
    target.replace('roomStatus=available', 'roomStatus=reserved'),
    `https://outside.example${target}`,
  ])
    expect(auditReturnTo(value, propertyId)).toBeUndefined();
  expect(auditReturnTo(target, eventId)).toBeUndefined();
});

test('recent exact-resource intent supplies paired dates instead of requesting all history', () => {
  const location = {
    propertyId,
    filters: { resourceType: 'Property', resourceId: propertyId },
    range: 'recent' as const,
  };
  const now = new Date('2026-10-22T12:00:00Z');
  expect(auditLocationFilters(location, now)).toMatchObject({
    fromUtc: '2026-10-15T12:00:00.000Z',
    toUtc: '2026-10-22T12:00:00.000Z',
  });
  expect(
    auditLocationFilters({ ...location, range: 'history' }, now).fromUtc,
  ).toBeUndefined();
  expect(
    auditLocationFilters({ propertyId, filters: {}, range: 'recent' }, now)
      .fromUtc,
  ).toBeUndefined();
});

test('round-trips an exact-resource history link and event with a safe contextual return', () => {
  const location = {
    propertyId,
    filters: { resourceType: 'Property', resourceId: propertyId },
    range: 'history' as const,
    eventId,
    returnTo: `/app/properties/${propertyId}?propertyId=${propertyId}`,
  };
  const href = auditHref(location);
  expect(parseAuditLocation(href.split('?')[1])).toEqual({
    ...location,
    eventId: undefined,
    filters: { ...location.filters, propertyId },
  });
  expect(href).toContain(`/app/audit/${eventId}?`);
  expect(href).not.toContain('eventId=');
  expect(href).not.toContain('cursor');
});

test('global links preserve exact workflow references without changing case', () => {
  const href = auditHref({
    propertyId: null,
    filters: { workflowReference: 'workflow&one' },
    range: 'history',
  });
  expect(parseAuditLocation(href.split('?')[1])).toMatchObject({
    propertyId: null,
    filters: { workflowReference: 'workflow&one' },
  });
});

test.each([
  `?propertyId=${propertyId}&scope=all`,
  '?scope=other',
  '?range=history',
  '?range=custom',
  '?limit=1e2',
  '?limit=0x32',
  '?limit=101',
  '?eventId=bad',
  '?scope=all&scope=all',
  '?cursor=private',
  '?action=a&action=b',
  '?range=recent&fromUtc=2026-10-01T00:00:00Z&toUtc=2026-10-02T00:00:00Z',
])('rejects invalid or ambiguous URL %s', (search) =>
  expect(() => parseAuditLocation(search)).toThrow(),
);

test.each([
  '//evil.test/app/users/a',
  '/\\evil.test/path',
  'https://evil.test',
  `/app/properties/${propertyId}?propertyId=${propertyId}&returnTo=/app`,
  `/app/properties/${propertyId}?propertyId=${propertyId}&scope=all`,
  '/app/access/roles/new?scope=all',
  '/app/audit?scope=all',
])('discards unsafe return destination %s', (value) =>
  expect(auditReturnTo(value, propertyId)).toBeUndefined(),
);

test('return links and builder reject contradictory scope instead of repairing it', () => {
  expect(() =>
    auditHref({ propertyId: '', filters: {}, range: 'recent' }),
  ).toThrow();
  expect(
    auditReturnTo(`/app/users/${eventId}?scope=all`, propertyId),
  ).toBeUndefined();
  expect(auditReturnTo(`/app/users/${eventId}?scope=all`, null)).toBeDefined();
  expect(() =>
    auditHref({ propertyId: null, filters: { propertyId }, range: 'recent' }),
  ).toThrow();
});

test('Audit returns preserve validated explorer state and reject mixed independent filters', () => {
  const target = `/app/properties/${propertyId}?propertyId=${propertyId}&tab=structure&structureBuildingId=${eventId}&structureFloorId=${propertyId}&structureBuildingPage=2&structureFloorPage=3&structureIndependentPage=4&structureRoomPage=5`;
  expect(auditReturnTo(target, propertyId)).toBe(target);
  expect(
    auditReturnTo(`${target}&structureRoomPage=6`, propertyId),
  ).toBeUndefined();
  expect(
    auditReturnTo(
      `${target}&roomIndependentOnly=true&roomBuildingId=${eventId}`,
      propertyId,
    ),
  ).toBeUndefined();
});
