// @vitest-environment node
import { capabilityKeys } from './capabilities';
import { can } from './session/session-contract';

test('T8: a misspelled capability fails type-checking', () => {
  // @ts-expect-error -- 'property.raed' is not a capability key.
  expect(can(null, 'property.raed')).toBe(false);
});

test('capability keys are unique', () => {
  expect(new Set(capabilityKeys).size).toBe(capabilityKeys.length);
});
