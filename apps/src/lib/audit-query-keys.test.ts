import { QueryClient } from '@tanstack/react-query';

import {
  actorQueryKey,
  actorRevisionPolicy,
  auditKeys,
  isAppQueryKey,
  propertyQueryPolicy,
  queryResource,
} from './query-keys';

const actor = { id: 'reader', accessVersion: 'revision' };
const propertyId = '10000000-0000-4000-8000-000000000001';
const eventId = '50000000-0000-4000-8000-000000000001';

const keys = [
  auditKeys.events(actor, propertyId, { action: 'Historical.Action' }, 'run-1'),
  auditKeys.actors(actor, propertyId, { search: 'An' }, 'lookup-1'),
  auditKeys.detail(actor, propertyId, eventId),
  auditKeys.filterOptions(actor, propertyId),
];

test.each(keys.map((queryKey) => ({ queryKey })))(
  'Audit resource $queryKey decodes into Property ownership',
  ({ queryKey }) => {
    expect(isAppQueryKey(queryKey)).toBe(true);
    expect(queryResource({ queryKey })).toMatchObject({
      resource: 'audit',
      propertyId,
    });
    expect(propertyQueryPolicy(actor, propertyId)({ queryKey })).toBe(true);
    expect(propertyQueryPolicy(actor, 'other')({ queryKey })).toBe(false);
    expect(
      actorRevisionPolicy({ ...actor, accessVersion: 'changed' })({ queryKey }),
    ).toBe(false);
  },
);

test('global keys, separate search runs, and malformed keys do not alias selected evidence', () => {
  const global = auditKeys.events(actor, null, {}, 'run-1');
  expect(isAppQueryKey(global)).toBe(true);
  expect(queryResource({ queryKey: global })).toMatchObject({
    propertyId: null,
  });
  expect(auditKeys.events(actor, propertyId, {}, 'run-2')).not.toEqual(keys[0]);
  for (const key of [
    actorQueryKey(
      actor,
      'audit',
      propertyId,
      'events',
      { cursor: 'secret' },
      'run',
    ),
    actorQueryKey(actor, 'audit', null, 'events', { propertyId }, 'run'),
    actorQueryKey(actor, 'audit', propertyId, 'actors', { limit: 99 }, 'run'),
    actorQueryKey(actor, 'audit', propertyId, 'detail'),
    actorQueryKey(actor, 'audit', propertyId, 'unknown'),
  ])
    expect(isAppQueryKey(key)).toBe(false);
});

test('Property cancellation aborts Audit reads and revision removal clears all Audit projections', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let started!: () => void;
  const ready = new Promise<void>((resolve) => {
    started = resolve;
  });
  const aborted = vi.fn();
  const pending = client
    .fetchQuery({
      queryKey: keys[0],
      queryFn: ({ signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            aborted();
            reject(new Error('aborted'));
          });
          started();
        }),
    })
    .catch(() => undefined);

  try {
    await ready;
    for (const key of keys.slice(1)) client.setQueryData(key, 'private');
    const other = auditKeys.detail(
      { ...actor, id: 'other' },
      propertyId,
      eventId,
    );
    client.setQueryData(other, 'other reader');
    await client.cancelQueries({
      predicate: propertyQueryPolicy(actor, propertyId),
    });
    await pending;
    expect(aborted).toHaveBeenCalledOnce();
    client.removeQueries({ predicate: actorRevisionPolicy(actor) });
    for (const key of keys) expect(client.getQueryData(key)).toBeUndefined();
    expect(client.getQueryData(other)).toBe('other reader');
  } finally {
    client.clear();
  }
});

test('nested response query keys cannot reuse flat v1 cache entries', () => {
  const flatEvents = actorQueryKey(
    actor,
    'audit',
    propertyId,
    'events',
    {},
    'run',
  );
  const flatDetail = actorQueryKey(
    actor,
    'audit',
    propertyId,
    'detail',
    eventId,
  );
  expect(auditKeys.events(actor, propertyId, {}, 'run')).not.toEqual(
    flatEvents,
  );
  expect(auditKeys.detail(actor, propertyId, eventId)).not.toEqual(flatDetail);
  expect(isAppQueryKey(flatEvents)).toBe(false);
  expect(isAppQueryKey(flatDetail)).toBe(false);
  expect(actorRevisionPolicy(actor)({ queryKey: flatEvents })).toBe(true);
});

test('neutral detail keys isolate old display responses and retain revocation invalidation', () => {
  const old = actorQueryKey(
    actor,
    'audit',
    propertyId,
    'detail',
    eventId,
    'nested-v1',
  );
  const current = auditKeys.detail(actor, propertyId, eventId);
  expect(current.at(-1)).toBe('neutral-v1');
  expect(current).not.toEqual(old);
  expect(isAppQueryKey(current)).toBe(true);
  expect(isAppQueryKey(old)).toBe(false);
  expect(actorRevisionPolicy(actor)({ queryKey: old })).toBe(true);
});
