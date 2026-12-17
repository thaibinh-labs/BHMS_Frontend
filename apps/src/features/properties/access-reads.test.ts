// @vitest-environment node
import { fixtureActors } from '@/lib/session/fixture-actors';

import { canCreateProperty } from './access-reads';

test('only active actors with global Property access and property.create may create', () => {
  const owner = fixtureActors.Owner;

  expect(canCreateProperty(owner)).toBe(true);
  expect(canCreateProperty({ ...owner, isActive: false })).toBe(false);
  expect(canCreateProperty({ ...owner, hasGlobalPropertyAccess: false })).toBe(
    false,
  );
  expect(canCreateProperty({ ...owner, globalCapabilities: [] })).toBe(false);
  expect(canCreateProperty(null)).toBe(false);
});
