import { actorQueryKey } from '@/lib/query-keys';

import { profileRefreshPolicy, usersKeys } from './users-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const match = (queryKey: readonly unknown[]) =>
  profileRefreshPolicy(actor, 'u')({ queryKey });
// Users cannot import Access internals; these mirror the Access descriptors.
const access = (resource: string, propertyId: string | null, userId?: string) =>
  actorQueryKey(actor, { module: 'access', resource, propertyId, userId });

test('Users list is the global Access directory key', () => {
  expect(usersKeys.list(actor, { page: 1 })).toEqual([
    ...access('users', null),
    { page: 1 },
  ]);
});

test('profile refresh includes account lists and target user access, never member/roles/hierarchy', () => {
  for (const scope of [null, 'p']) {
    expect(match(access('users', scope))).toBe(true);
    expect(match(access('user', scope, 'u'))).toBe(true);
    expect(match(access('user', scope, 'other'))).toBe(false);
    expect(match(access('member', scope, 'u'))).toBe(false);
    expect(match(access('roles', scope))).toBe(false);
  }

  expect(match(usersKeys.account(actor, 'u'))).toBe(true);
  expect(match(usersKeys.account(actor, 'other'))).toBe(false);
  expect(
    match(usersKeys.account({ ...actor, accessVersion: 'old' }, 'u')),
  ).toBe(false);
  expect(
    match(actorQueryKey(actor, { module: 'properties', resource: 'property' })),
  ).toBe(false);
});
