import {
  accessKeys,
  actorQueryKey,
  actorRefreshPolicy,
  actorRevisionPolicy,
  hierarchyKeys,
  hierarchyRefreshPolicy,
  profileRefreshPolicy,
  usersKeys,
} from './query-keys';
const actor = { id: 'a', accessVersion: 'v1' };
const query = (...parts: unknown[]) => ({
  queryKey: actorQueryKey(actor, ...parts),
});
test('factories preserve released tuple ordering without caching command inputs', () => {
  expect(hierarchyKeys.floor(actor, 'p', 'b', 'f')).toEqual([
    'actor',
    'a',
    'v1',
    'floor',
    'p',
    'b',
    'f',
  ]);
  expect(usersKeys.account(actor, 'u')).toEqual([
    'actor',
    'a',
    'v1',
    'user-account',
    'u',
  ]);
  expect(accessKeys.scoped(actor, null, 'users', { page: 1 })).toEqual([
    'actor',
    'a',
    'v1',
    'access',
    'global',
    'users',
    { page: 1 },
  ]);
});
test('ordinary refresh policies match revision and parents while authority refresh excludes other actors', () => {
  const hierarchy = hierarchyRefreshPolicy(actor, {
    propertyId: 'p',
    buildingId: 'b',
  });
  expect(hierarchy(query('floor', 'p', 'b', 'f'))).toBe(true);
  expect(hierarchy(query('floor', 'p', 'other', 'f'))).toBe(false);
  expect(hierarchy(query('floor', 'other', 'b', 'f'))).toBe(false);
  const old = {
    queryKey: actorQueryKey(
      { ...actor, accessVersion: 'old' },
      'floor',
      'p',
      'b',
      'f',
    ),
  };
  expect(hierarchy(old)).toBe(false);
  expect(actorRevisionPolicy(actor)(old)).toBe(false);
  expect(actorRefreshPolicy(actor)(old)).toBe(true);
  expect(
    actorRefreshPolicy(actor)({
      queryKey: actorQueryKey({ ...actor, id: 'other' }, 'users'),
    }),
  ).toBe(false);
  expect(actorRefreshPolicy(null)(query('users'))).toBe(false);
  const profile = profileRefreshPolicy(actor, 'u');
  expect(profile(query('user-account', 'u'))).toBe(true);
  expect(profile(query('user-account', 'other'))).toBe(false);
  expect(profile(query('users', { page: 1 }))).toBe(true);
  expect(profile(query('property', 'p'))).toBe(false);
});
