// @vitest-environment node
import { expect, test } from 'vitest';

import { propertyScopeSwitchHref } from '@/app/property-scope-navigation';
import { auditReturnTo } from '@/config/audit-navigation';
import { roomsHref } from '@/features/properties/navigation/property-links';
import { propertyReturnHref } from '@/features/properties/navigation/property-return';
import { propertyRouteContext } from '@/features/properties/navigation/property-route-context';

const p = '123e4567-e89b-42d3-a456-426614174000';
const r = '123e4567-e89b-42d3-a456-426614174001';

test('Room routes preserve Property scope and filters while rejecting conflicting scope', () => {
  const path = `/app/properties/${p}/rooms`;
  const search = `?propertyId=${p}&buildingId=${r}&page=2`;
  expect(propertyRouteContext(path, search)).toMatchObject({
    kind: 'selected',
    target: 'room-list',
    canonical: true,
  });
  expect(propertyRouteContext(path, `?propertyId=${r}`)).toEqual({
    kind: 'invalid',
  });
  expect(propertyScopeSwitchHref({ pathname: path, search }, r)).toBe(
    roomsHref(r),
  );
  expect(
    propertyReturnHref(
      `?returnTo=${encodeURIComponent(path + search)}`,
      '/',
      p,
    ),
  ).toBe(path + search);
  expect(
    propertyReturnHref(
      `?returnTo=${encodeURIComponent(path + search)}`,
      '/',
      r,
    ),
  ).toBe('/');
});

test('Audit returns only to the scoped Room detail', () => {
  const detail = `/app/properties/${p}/rooms/${r}?propertyId=${p}`;
  expect(auditReturnTo(detail, p)).toBe(detail);
  expect(auditReturnTo(detail, r)).toBeUndefined();
  expect(
    auditReturnTo(`/app/properties/${p}/rooms/new?propertyId=${p}`, p),
  ).toBeUndefined();
});
