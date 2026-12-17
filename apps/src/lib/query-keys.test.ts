// @vitest-environment node
import { QueryClient } from '@tanstack/react-query';

import {
  actorQueryIdentity,
  actorQueryKey,
  actorRefreshPolicy,
  actorRevisionPolicy,
  moduleRefreshPolicy,
  propertyQueryPolicy,
  queryDescriptor,
} from './query-keys';

const actor = { id: 'a', accessVersion: 'v1' };
const room = { module: 'properties', resource: 'room', propertyId: 'p' };
const key = (who = actor, descriptor: object = room) => ({
  queryKey: actorQueryKey(who, descriptor),
});

test('keys lead with actor and revision, and anonymous keys are explicit', () => {
  expect(actorQueryKey(actor, room, { page: 1 })).toEqual([
    'actor',
    'a',
    'v1',
    room,
    { page: 1 },
  ]);
  expect(actorQueryKey(null, room).slice(0, 3)).toEqual([
    'actor',
    'anonymous',
    'none',
  ]);
  expect(
    actorQueryIdentity({ queryKey: ['actor', 123, 'v1'] }),
  ).toBeUndefined();
});

test('descriptors decode only from actor keys with a module and resource', () => {
  expect(queryDescriptor(key())).toBe(room);
  for (const queryKey of [
    ['other', 'a', 'v1', room],
    actorQueryKey(actor, 'room', 'p'),
    actorQueryKey(actor, { module: 'properties' }),
  ])
    expect(queryDescriptor({ queryKey })).toBeUndefined();
});

test('authority refresh spans revisions; ordinary refresh needs the current one', () => {
  const old = key({ ...actor, accessVersion: 'old' });
  expect(actorRefreshPolicy(actor)(old)).toBe(true);
  expect(actorRevisionPolicy(actor)(old)).toBe(false);
  expect(actorRevisionPolicy(actor)(key())).toBe(true);
  expect(actorRefreshPolicy(actor)(key({ ...actor, id: 'other' }))).toBe(false);
  expect(actorRefreshPolicy(null)(key())).toBe(false);
});

test('module policy refreshes one module at the current revision, optionally per Property', () => {
  const audit = { module: 'audit', resource: 'events', propertyId: 'p' };
  expect(moduleRefreshPolicy(actor, 'properties')(key())).toBe(true);
  expect(moduleRefreshPolicy(actor, 'properties', 'p')(key())).toBe(true);
  expect(moduleRefreshPolicy(actor, 'properties', 'other')(key())).toBe(false);
  expect(moduleRefreshPolicy(actor, 'properties')(key(actor, audit))).toBe(
    false,
  );
  expect(
    moduleRefreshPolicy(
      actor,
      'properties',
    )(key({ ...actor, accessVersion: 'old' })),
  ).toBe(false);
});

test('Property policy matches any module of this actor in that Property and cancels its reads', async () => {
  const match = propertyQueryPolicy(actor, 'p');
  expect(match(key({ ...actor, accessVersion: 'old' }))).toBe(true);
  expect(
    match(key(actor, { module: 'audit', resource: 'events', propertyId: 'p' })),
  ).toBe(true);
  expect(match(key(actor, { ...room, propertyId: 'other' }))).toBe(false);
  expect(
    match(
      key(actor, { module: 'access', resource: 'users', propertyId: null }),
    ),
  ).toBe(false);
  expect(match(key({ ...actor, id: 'other' }))).toBe(false);

  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const aborted = vi.fn();
  let started!: () => void;
  const ready = new Promise<void>((resolve) => (started = resolve));
  const pending = client
    .fetchQuery({
      queryKey: key().queryKey,
      queryFn: ({ signal }) => {
        signal.addEventListener('abort', aborted);
        started();

        return new Promise(() => undefined);
      },
    })
    .catch(() => undefined);

  try {
    await ready;
    await client.cancelQueries({ predicate: match });
    await pending;
    expect(aborted).toHaveBeenCalledOnce();
  } finally {
    client.clear();
  }
});
