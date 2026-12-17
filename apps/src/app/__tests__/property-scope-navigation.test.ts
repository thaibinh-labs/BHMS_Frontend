// @vitest-environment node
import { fixtureIds } from '@/testing/mocks/access-fixtures';

import { propertyScopeSwitchHref } from '../property-scope-navigation';

const P = fixtureIds.propertyA;
const Q = fixtureIds.propertyB;

test.each<[string, string, string | null, string]>([
  [
    '/app/audit',
    '?scope=all&range=custom&actorId=old&fromUtc=old',
    P,
    `/app/audit?propertyId=${P}`,
  ],
  [
    '/app/audit/event',
    `?propertyId=${P}&cursor=old&returnTo=old&unknown=old`,
    null,
    '/app/audit?scope=all',
  ],
  [
    `/app/properties/${P}/buildings/30000000-0000-4000-8000-000000000001`,
    `?propertyId=${P}`,
    Q,
    `/app/properties/${Q}?propertyId=${Q}`,
  ],
  [`/app/properties/${P}`, `?propertyId=${P}`, null, '/app/properties'],
  [
    '/app/invoices',
    `?propertyId=${P}&page=3&buildingId=old&floorId=old&custom=kept`,
    Q,
    `/app/invoices?custom=kept&propertyId=${Q}`,
  ],
  [
    '/app/auditor',
    '?scope=all&custom=kept',
    P,
    `/app/auditor?custom=kept&propertyId=${P}`,
  ],
])(
  'switches %s without carrying obsolete scope state',
  (pathname, search, propertyId, expected) => {
    expect(propertyScopeSwitchHref({ pathname, search }, propertyId)).toBe(
      expected,
    );
  },
);
