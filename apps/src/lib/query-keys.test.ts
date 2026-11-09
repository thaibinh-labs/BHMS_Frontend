import { QueryClient } from '@tanstack/react-query';
import { expectTypeOf } from 'vitest';

import type { HierarchyListInput, ListInput } from './api-contracts';
import {
  type ActorQueryKey,
  accessKeys,
  accessMemberQuery,
  actorQueryIdentity,
  isAppQueryKey,
  propertyQueryPolicy,
  queryResource,
  actorQueryKey,
  actorRefreshPolicy,
  actorRevisionPolicy,
  hierarchyKeys,
  hierarchyRefreshPolicy,
  moduleRefreshPolicy,
  profileRefreshPolicy,
  scopedQueryKey,
  usersKeys,
} from './query-keys';
import { normalizeRoomQueryFilters } from './room-query-filters';

const actor = { id: 'a', accessVersion: 'v1' };

test('Room false/omitted independent filters share a key without mutating input', () => {
  const input = Object.freeze({ independentOnly: false, page: 2 });
  const canonical = hierarchyKeys.rooms(actor, 'p', { page: 2 });
  expect(hierarchyKeys.rooms(actor, 'p', input)).toStrictEqual(canonical);
  expect(
    hierarchyKeys.rooms(actor, 'p', { independentOnly: undefined, page: 2 }),
  ).toStrictEqual(canonical);
  expect(normalizeRoomQueryFilters(input)).toStrictEqual({ page: 2 });
  expect(input.independentOnly).toBe(false);
  expect(
    hierarchyKeys.rooms(actor, 'p', { independentOnly: true, page: 2 }),
  ).not.toEqual(canonical);
});

test('independent Room pages remain decoded, scoped, and refreshable across actor revisions', () => {
  const key = hierarchyKeys.rooms(actor, 'p', {
    independentOnly: true,
    page: 2,
  });
  expect(queryResource({ queryKey: key })).toEqual({
    resource: 'rooms',
    propertyId: 'p',
  });
  expect(isAppQueryKey(key)).toBe(true);
  expect(propertyQueryPolicy(actor, 'p')({ queryKey: key })).toBe(true);
  expect(
    hierarchyRefreshPolicy(actor, { propertyId: 'p' })({ queryKey: key }),
  ).toBe(true);
  expect(propertyQueryPolicy(actor, 'other')({ queryKey: key })).toBe(false);
  expect(
    propertyQueryPolicy({ ...actor, id: 'other' }, 'p')({ queryKey: key }),
  ).toBe(false);
  const previous = hierarchyKeys.rooms(
    { ...actor, accessVersion: 'old' },
    'p',
    { independentOnly: true },
  );
  expect(propertyQueryPolicy(actor, 'p')({ queryKey: previous })).toBe(true);
  expect(
    hierarchyRefreshPolicy(actor, { propertyId: 'p' })({ queryKey: previous }),
  ).toBe(false);
  expect(
    isAppQueryKey(
      actorQueryKey(actor, 'rooms', 'p', { independentOnly: 'true' }),
    ),
  ).toBe(false);
});

test('Property cancellation aborts independent queries and hierarchy refresh invalidates their cache', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const independent = hierarchyKeys.rooms(actor, 'p', {
    independentOnly: true,
  });
  const other = hierarchyKeys.rooms(actor, 'other', { independentOnly: true });
  const aborted = vi.fn();
  let started!: () => void;
  const ready = new Promise<void>((resolve) => {
    started = resolve;
  });

  try {
    const pending = client
      .fetchQuery({
        queryKey: independent,
        queryFn: ({ signal }) => {
          signal.addEventListener('abort', aborted);
          started();

          return new Promise(() => undefined);
        },
      })
      .catch(() => undefined);
    await ready;
    await client.cancelQueries({ predicate: propertyQueryPolicy(actor, 'p') });
    await pending;
    expect(aborted).toHaveBeenCalledOnce();
    client.setQueryData(independent, { items: [], totalCount: 0 });
    client.setQueryData(other, { items: [], totalCount: 0 });
    await client.invalidateQueries({
      predicate: hierarchyRefreshPolicy(actor, { propertyId: 'p' }),
    });
    expect(client.getQueryState(independent)?.isInvalidated).toBe(true);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  } finally {
    client.clear();
  }
});

test('paged location caches remain scoped and participate in hierarchy refresh', () => {
  const first = {
    queryKey: hierarchyKeys.roomLocations(actor, 'p', 'b', {
      search: 'Floor',
      pageSize: 50,
    }),
  };
  expect(isAppQueryKey(first.queryKey)).toBe(true);
  expect(queryResource(first)).toMatchObject({
    resource: 'room-locations',
    propertyId: 'p',
  });
  expect(hierarchyRefreshPolicy(actor, { propertyId: 'p' })(first)).toBe(true);
  expect(hierarchyRefreshPolicy(actor, { propertyId: 'other' })(first)).toBe(
    false,
  );
  expect(
    hierarchyRefreshPolicy(
      { ...actor, accessVersion: 'v2' },
      { propertyId: 'p' },
    )(first),
  ).toBe(false);
  expect(
    hierarchyKeys.roomLocations(actor, 'p', 'b', {
      search: 'Other',
      pageSize: 50,
    }),
  ).not.toEqual(first.queryKey);
});

const query = (...parts: unknown[]) => ({
  queryKey: actorQueryKey(actor, ...parts),
});

test('factories preserve released tuple ordering without caching command inputs', () => {
  expectTypeOf(hierarchyKeys.floor(actor, 'p', 'b', 'f')).toEqualTypeOf<
    ActorQueryKey<readonly ['floor', string, string, string]>
  >();
  expectTypeOf<Parameters<typeof accessKeys.users>[2]>().toEqualTypeOf<
    Readonly<ListInput>
  >();
  expectTypeOf<Parameters<typeof hierarchyKeys.properties>[1]>().toEqualTypeOf<
    Readonly<HierarchyListInput>
  >();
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
  expect(accessKeys.users(actor, null, { page: 1 })).toEqual([
    'actor',
    'a',
    'v1',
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

const list = { search: 'A', page: 2, pageSize: 20 };
const hierarchyList = { ...list, status: 'active' as const };

const factories = [
  {
    name: 'properties',
    key: hierarchyKeys.properties(actor, hierarchyList),
    tail: ['properties', hierarchyList],
  },
  {
    name: 'options',
    key: hierarchyKeys.propertyOptions(actor),
    tail: ['properties', 'switcher-options'],
  },
  {
    name: 'property',
    key: hierarchyKeys.property(actor, 'p'),
    tail: ['property', 'p'],
  },
  {
    name: 'access',
    key: hierarchyKeys.access(actor, 'p'),
    tail: ['property-access', 'p'],
  },
  {
    name: 'buildings',
    key: hierarchyKeys.buildings(actor, 'p', hierarchyList),
    tail: ['buildings', 'p', hierarchyList],
  },
  {
    name: 'building',
    key: hierarchyKeys.building(actor, 'p', 'b'),
    tail: ['building', 'p', 'b'],
  },
  {
    name: 'floors',
    key: hierarchyKeys.floors(actor, 'p', 'b', hierarchyList),
    tail: ['floors', 'p', 'b', hierarchyList],
  },
  {
    name: 'floor',
    key: hierarchyKeys.floor(actor, 'p', 'b', 'f'),
    tail: ['floor', 'p', 'b', 'f'],
  },
  { name: 'accounts', key: usersKeys.list(actor, list), tail: ['users', list] },
  {
    name: 'account',
    key: usersKeys.account(actor, 'u'),
    tail: ['user-account', 'u'],
  },
  {
    name: 'onboarding',
    key: usersKeys.onboardingRoles(actor, 'p'),
    tail: ['onboarding-roles', 'p'],
  },
  {
    name: 'access users',
    key: accessKeys.users(actor, null, list),
    tail: ['users', list],
  },
  {
    name: 'access user',
    key: accessKeys.user(actor, null, 'u'),
    tail: ['access', 'global', 'user', 'u'],
  },
  {
    name: 'member',
    key: accessKeys.member(actor, 'p', 'u'),
    tail: ['access', 'p', 'member', 'u'],
  },
  {
    name: 'roles',
    key: accessKeys.roles(actor, 'p'),
    tail: ['access', 'p', 'roles'],
  },
  {
    name: 'capabilities',
    key: accessKeys.capabilities(actor),
    tail: ['capabilities'],
  },
];

test.each(factories)(
  '$name retains its exact tuple and matches only its actor/revision',
  ({ key, tail }) => {
    expect(key).toEqual(['actor', 'a', 'v1', ...tail]);
    expect(isAppQueryKey(key)).toBe(true);
    expect(queryResource({ queryKey: key })).toBeDefined();
    expect(actorRefreshPolicy(actor)({ queryKey: key })).toBe(true);
    expect(
      actorRevisionPolicy({ ...actor, accessVersion: 'older' })({
        queryKey: key,
      }),
    ).toBe(false);
    expect(
      actorRefreshPolicy({ ...actor, id: 'other' })({ queryKey: key }),
    ).toBe(false);
  },
);

test.each([
  [],
  ['other', 'a', 'v1', 'properties', {}],
  ['actor', 'a'],
  ['actor', 'a', 1, 'floor', 'p', 'b', 'f'],
  actorQueryKey(actor, 'floor', 'p', 'b'),
  actorQueryKey(actor, 'floor', 'p', 'b', 'f', 'extra'),
  actorQueryKey(actor, 'floors', 'p', 'b', 'not-a-list'),
  actorQueryKey(actor, 'users', { page: 'wrong' }),
  actorQueryKey(actor, 'properties', { status: 'unknown' }),
  actorQueryKey(actor, 'properties', new Date()),
  actorQueryKey(actor, 'users', { password: 'secret' }),
  actorQueryKey(actor, 'access', 'p', 'user'),
  actorQueryKey(actor, 'access', 'p', 'user', {}),
  actorQueryKey(actor, 'access', 'p', 'roles', 'extra'),
  actorQueryKey(actor, 'access', 'p', 'unknown', 'u'),
  actorQueryKey(actor, 'unknown-resource', 'p'),
])(
  'resource matching safely rejects malformed/unrelated key %#',
  (...queryKey) => {
    // Vitest spreads array cases into arguments.
    expect(isAppQueryKey(queryKey)).toBe(false);
    expect(queryResource({ queryKey })).toBeUndefined();
    expect(profileRefreshPolicy(actor, 'u')({ queryKey })).toBe(false);
    expect(hierarchyRefreshPolicy(actor)({ queryKey })).toBe(false);
  },
);

test('authority refresh includes old and unknown resources but rejects other actor identities', () => {
  const key = actorQueryKey(
    { ...actor, accessVersion: 'old' },
    'unknown-resource',
  );
  expect(actorQueryIdentity({ queryKey: key })).toEqual({
    actorId: 'a',
    revision: 'old',
  });
  expect(actorRefreshPolicy(actor)({ queryKey: key })).toBe(true);
  expect(actorRevisionPolicy(actor)({ queryKey: key })).toBe(false);
  expect(
    actorQueryIdentity({ queryKey: ['actor', 123, 'v1'] }),
  ).toBeUndefined();
  expect(hierarchyKeys.property(null, null)).toEqual([
    'actor',
    'anonymous',
    'none',
    'property',
    null,
  ]);
});

test('profile refresh includes account lists and target user access across scopes, never member/roles/hierarchy', () => {
  const match = (queryKey: readonly unknown[]) =>
    profileRefreshPolicy(actor, 'u')({ queryKey });

  for (const scope of [null, 'p', 'other']) {
    expect(match(accessKeys.users(actor, scope, list))).toBe(true);
    expect(match(accessKeys.user(actor, scope, 'u'))).toBe(true);
    expect(match(accessKeys.user(actor, scope, 'other'))).toBe(false);
    expect(match(accessKeys.member(actor, scope, 'u'))).toBe(false);
    expect(match(accessKeys.roles(actor, scope))).toBe(false);
  }

  expect(match(usersKeys.list(actor, list))).toBe(true);
  expect(match(usersKeys.account(actor, 'u'))).toBe(true);
  expect(match(usersKeys.account(actor, 'other'))).toBe(false);
  expect(match(hierarchyKeys.property(actor, 'p'))).toBe(false);
});

test('hierarchy refresh preserves its Property/Building dependency sets and Header options', () => {
  const match = (queryKey: readonly unknown[]) =>
    hierarchyRefreshPolicy(actor, { propertyId: 'p', buildingId: 'b' })({
      queryKey,
    });

  for (const key of [
    hierarchyKeys.properties(actor, {}),
    hierarchyKeys.propertyOptions(actor),
    hierarchyKeys.property(actor, 'p'),
    hierarchyKeys.access(actor, 'p'),
    hierarchyKeys.buildings(actor, 'p', {}),
    hierarchyKeys.building(actor, 'p', 'other'),
    hierarchyKeys.floors(actor, 'p', 'b', {}),
    hierarchyKeys.floor(actor, 'p', 'b', 'f'),
  ])
    expect(match(key)).toBe(true);
  for (const key of [
    hierarchyKeys.property(actor, 'other'),
    hierarchyKeys.floor(actor, 'p', 'other', 'f'),
    hierarchyKeys.floors(actor, 'p', 'other', {}),
    usersKeys.onboardingRoles(actor, 'p'),
    accessKeys.roles(actor, 'p'),
  ])
    expect(match(key)).toBe(false);
  expect(
    hierarchyRefreshPolicy(actor)({
      queryKey: hierarchyKeys.floor(actor, 'other', 'other', 'f'),
    }),
  ).toBe(true);
  expect(
    hierarchyRefreshPolicy(actor, { propertyId: 'p' })({
      queryKey: hierarchyKeys.floor(actor, 'p', 'other', 'f'),
    }),
  ).toBe(true);
});

test('Property cancellation and member-removal skip checks use named resource identities', () => {
  const match = (queryKey: readonly unknown[]) =>
    propertyQueryPolicy(actor, 'p')({ queryKey });

  expect(match(accessKeys.member(actor, 'p', 'u'))).toBe(true);
  expect(
    match(usersKeys.onboardingRoles({ ...actor, accessVersion: 'old' }, 'p')),
  ).toBe(true);
  expect(match(hierarchyKeys.floor(actor, 'other', 'b', 'f'))).toBe(false);
  expect(match(usersKeys.account(actor, 'p'))).toBe(false);
  expect(match(accessKeys.member({ ...actor, id: 'other' }, 'p', 'u'))).toBe(
    false,
  );
  expect(accessMemberQuery(accessKeys.member(actor, 'p', 'u'), 'u')).toBe(true);
  expect(accessMemberQuery(accessKeys.member(actor, 'p', 'other'), 'u')).toBe(
    false,
  );
  expect(accessMemberQuery(accessKeys.user(actor, 'p', 'u'), 'u')).toBe(false);
  expect(accessMemberQuery(['member', 'u'], 'u')).toBe(false);
});

test('Structure infinite families isolate cache shapes and participate in actual cancellation and refresh', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const rooms = hierarchyKeys.structureRooms(actor, 'p', {
    independentOnly: true,
    page: 1,
    pageSize: 20,
  });
  const buildings = hierarchyKeys.structureBuildings(actor, 'p', {
    page: 1,
    pageSize: 20,
  });
  const floors = hierarchyKeys.structureFloors(actor, 'p', 'b', {
    page: 1,
    pageSize: 20,
  });
  const ordinary = hierarchyKeys.rooms(actor, 'p', {
    independentOnly: true,
    page: 1,
    pageSize: 20,
  });
  const other = hierarchyKeys.structureRooms(actor, 'other', {
    independentOnly: true,
  });
  const aborted = vi.fn();
  let started!: () => void;
  const ready = new Promise<void>((resolve) => {
    started = resolve;
  });

  try {
    const pending = client
      .fetchInfiniteQuery({
        queryKey: rooms,
        initialPageParam: 1,
        queryFn: ({ signal }) => {
          signal.addEventListener('abort', aborted);
          started();

          return new Promise(() => undefined);
        },
        getNextPageParam: () => undefined,
      })
      .catch(() => undefined);
    await ready;
    await client.cancelQueries({ predicate: propertyQueryPolicy(actor, 'p') });
    await pending;
    expect(aborted).toHaveBeenCalledOnce();
    client.setQueryData(ordinary, { items: [], totalCount: 0 });
    for (const key of [rooms, buildings, floors, other])
      client.setQueryData(key, { pages: [], pageParams: [] });
    await client.invalidateQueries({
      predicate: hierarchyRefreshPolicy(actor, {
        propertyId: 'p',
        buildingId: 'b',
      }),
    });

    for (const key of [rooms, buildings, floors]) {
      expect(isAppQueryKey(key)).toBe(true);
      expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    }

    expect(client.getQueryData(ordinary)).toEqual({ items: [], totalCount: 0 });
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
    expect(queryResource({ queryKey: floors })).toEqual({
      resource: 'floors',
      propertyId: 'p',
      buildingId: 'b',
    });
    expect(
      hierarchyRefreshPolicy(actor, {
        propertyId: 'p',
        buildingId: 'different',
      })({ queryKey: floors }),
    ).toBe(false);
    expect(
      propertyQueryPolicy(
        { ...actor, id: 'different' },
        'p',
      )({ queryKey: rooms }),
    ).toBe(false);
    expect(
      hierarchyRefreshPolicy(
        { ...actor, accessVersion: 'old' },
        { propertyId: 'p' },
      )({ queryKey: rooms }),
    ).toBe(false);
  } finally {
    client.clear();
  }
});

test('T6: scoped keys for new domains join Property policies', () => {
  const p1 = '10000000-0000-4000-8000-000000000001';
  const p2 = '10000000-0000-4000-8000-000000000002';
  const queryKey = scopedQueryKey(actor, 'tenants', { propertyId: p1 }, 'list');

  expect(queryKey).toEqual([
    'actor',
    'a',
    'v1',
    'tenants',
    { propertyId: p1 },
    'list',
  ]);
  expect(isAppQueryKey(queryKey)).toBe(true);
  expect(queryResource({ queryKey })).toEqual({
    resource: 'tenants',
    propertyId: p1,
  });
  expect(propertyQueryPolicy(actor, p1)({ queryKey })).toBe(true);
  expect(propertyQueryPolicy(actor, p2)({ queryKey })).toBe(false);
  expect(moduleRefreshPolicy(actor, 'tenants')({ queryKey })).toBe(true);
  expect(moduleRefreshPolicy(actor, 'tenants', p2)({ queryKey })).toBe(false);
  expect(moduleRefreshPolicy(actor, 'contracts')({ queryKey })).toBe(false);
  expect(
    moduleRefreshPolicy(
      { ...actor, accessVersion: 'v2' },
      'tenants',
    )({
      queryKey,
    }),
  ).toBe(false);
});

test('unknown domains without a scope object stay unrecognized', () => {
  expect(isAppQueryKey(actorQueryKey(actor, 'tenants', 'p1'))).toBe(false);
  expect(
    isAppQueryKey(actorQueryKey(actor, 'tenants', { propertyId: 1 })),
  ).toBe(false);
});
