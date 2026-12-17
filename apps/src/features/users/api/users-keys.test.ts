// @vitest-environment node
import { actorQueryKey } from '@/lib/query-keys';

import { profileRefreshPolicy, usersKeys } from './users-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const match = (queryKey: readonly unknown[]) =>
  profileRefreshPolicy(actor, 'u')({ queryKey });

test('profile refresh includes account lists and the target account, never roles or hierarchy', () => {
  expect(match(usersKeys.list(actor, { page: 1 }))).toBe(true);
  expect(match(usersKeys.list(actor, { propertyId: 'p' }))).toBe(true);
  expect(match(usersKeys.account(actor, 'u'))).toBe(true);
  expect(match(usersKeys.account(actor, 'other'))).toBe(false);
  expect(match(usersKeys.roles(actor))).toBe(false);
  expect(
    match(usersKeys.account({ ...actor, accessVersion: 'old' }, 'u')),
  ).toBe(false);
  expect(
    match(actorQueryKey(actor, { module: 'properties', resource: 'property' })),
  ).toBe(false);
});
