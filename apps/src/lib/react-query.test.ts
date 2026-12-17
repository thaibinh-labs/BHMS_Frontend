// @vitest-environment node
import {
  CancelledError,
  QueryClient,
  QueryObserver,
  type QueryKey,
} from '@tanstack/react-query';
import { CanceledError } from 'axios';

import { useNotifications } from '@/components/ui/notifications';

import { toApiError } from './api-error';
import {
  createAppQueryClient,
  invalidateQueriesAndWait,
  queryConfig,
  withQueryFeedbackOwner,
} from './react-query';

const failure = toApiError(500, {
  title: 'RAW SERVER TITLE',
  detail: 'RAW SERVER DETAIL',
});

const clients: QueryClient[] = [];
const subscriptions: (() => void)[] = [];

const notifications = () => useNotifications.getState().notifications;

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });

  return { promise, resolve, reject };
};

// Let promise reactions finish before asserting that an aggregate is still pending.
const flushReactions = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0));

const createClient = () => {
  const client = createAppQueryClient();
  clients.push(client);

  return client;
};

// Fresh initial data avoids a subscription-triggered fetch; each test explicitly
// awaits its own refetch so success and rejection cannot be confused.
const observe = (
  client: QueryClient,
  queryKey: QueryKey,
  queryFn: () => Promise<string>,
  options: {
    enabled?: boolean;
    meta?: { feedback: 'automatic' | 'silent' };
  } = {},
) => {
  const observer = new QueryObserver(client, {
    queryKey,
    queryFn,
    initialData: 'cached',
    ...options,
  });
  subscriptions.push(observer.subscribe(() => undefined));

  return observer;
};

beforeEach(() => {
  useNotifications.setState(useNotifications.getInitialState(), true);
});

afterEach(() => {
  subscriptions.splice(0).forEach((unsubscribe) => unsubscribe());
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

test('retries a failed query once using the shared query convention', async () => {
  const client = new QueryClient({ defaultOptions: queryConfig });
  clients.push(client);
  let attempts = 0;

  await expect(
    client.fetchQuery({
      queryKey: ['retry-proof'],
      queryFn: async () => {
        attempts += 1;
        if (attempts === 1) throw { status: null };

        return 'recovered';
      },
    }),
  ).resolves.toBe('recovered');

  expect(attempts).toBe(2);
});

test('active reads notify exactly once only after the network retry has failed', async () => {
  const client = createClient();
  let rejectRetry!: (error: unknown) => void;
  const networkError = toApiError(null, null);
  const queryFn = vi
    .fn()
    .mockRejectedValueOnce(networkError)
    .mockImplementationOnce(
      () =>
        new Promise<string>((_resolve, reject) => {
          rejectRetry = reject;
        }),
    );
  const observer = observe(client, ['terminal-read'], queryFn);
  const addNotification = vi.spyOn(
    useNotifications.getState(),
    'addNotification',
  );
  const pending = observer.refetch({ throwOnError: true });
  const rejection = (async () => {
    await expect(pending).rejects.toBe(networkError);
  })();

  await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
  expect(
    client
      .getQueryCache()
      .find({ queryKey: ['terminal-read'] })
      ?.isActive(),
  ).toBe(true);
  expect(addNotification).not.toHaveBeenCalled();
  expect(notifications()).toEqual([]);
  rejectRetry(networkError);
  await rejection;

  expect(queryFn).toHaveBeenCalledTimes(2);
  expect(addNotification).toHaveBeenCalledTimes(1);
  expect(notifications()).toHaveLength(1);
  expect(notifications()[0]).toMatchObject({
    type: 'error',
    title: 'Không thể hoàn tất yêu cầu',
    resource: client.getQueryCache().find({ queryKey: ['terminal-read'] })
      ?.queryHash,
  });
});

test('a recovered network retry does not produce an error toast', async () => {
  const client = createClient();
  const queryFn = vi
    .fn()
    .mockRejectedValueOnce(toApiError(null, null))
    .mockResolvedValueOnce('recovered');
  const observer = observe(client, ['recovered-read'], queryFn);

  await expect(observer.refetch({ throwOnError: true })).resolves.toMatchObject(
    {
      data: 'recovered',
      status: 'success',
    },
  );

  expect(queryFn).toHaveBeenCalledTimes(2);
  expect(notifications()).toEqual([]);
});

test.each([
  [400, undefined, 1],
  [401, undefined, 1],
  [403, undefined, 1],
  [404, undefined, 1],
  [409, undefined, 1],
  [500, undefined, 2],
  [503, undefined, 2],
  [null, 'invalid_response', 1],
])(
  'status %s with code %s uses %s attempts before one terminal toast',
  async (status, code, attempts) => {
    const client = createClient();
    const error = toApiError(status, { code });
    const queryFn = vi.fn().mockRejectedValue(error);
    const observer = observe(client, ['retry-policy', status, code], queryFn);
    const addNotification = vi.spyOn(
      useNotifications.getState(),
      'addNotification',
    );

    await expect(observer.refetch({ throwOnError: true })).rejects.toBe(error);

    expect(queryFn).toHaveBeenCalledTimes(attempts);
    expect(addNotification).toHaveBeenCalledTimes(1);
    expect(notifications()).toHaveLength(1);
  },
);

test('an inactive fetch rejects after retry without producing feedback', async () => {
  const client = createClient();
  const queryFn = vi.fn().mockRejectedValue(failure);

  await expect(
    client.fetchQuery({
      queryKey: ['inactive-read'],
      queryFn,
    }),
  ).rejects.toBe(failure);

  expect(queryFn).toHaveBeenCalledTimes(2);
  expect(
    client
      .getQueryCache()
      .find({ queryKey: ['inactive-read'] })
      ?.isActive(),
  ).toBe(false);
  expect(notifications()).toEqual([]);
});

test('a disabled observer is inactive even when a manual refetch rejects', async () => {
  const client = createClient();
  const observer = observe(
    client,
    ['disabled-read'],
    vi.fn().mockRejectedValue(failure),
    { enabled: false },
  );

  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(failure);

  expect(
    client
      .getQueryCache()
      .find({ queryKey: ['disabled-read'] })
      ?.isActive(),
  ).toBe(false);
  expect(notifications()).toEqual([]);
});

test('meta.feedback silent suppresses an active terminal read', async () => {
  const client = createClient();
  const observer = observe(
    client,
    ['silent-read'],
    vi.fn().mockRejectedValue(failure),
    { meta: { feedback: 'silent' } },
  );

  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(failure);

  expect(
    client
      .getQueryCache()
      .find({ queryKey: ['silent-read'] })
      ?.isActive(),
  ).toBe(true);
  expect(notifications()).toEqual([]);
});

test('explicit automatic feedback uses safe unexpected copy without raw title or detail', async () => {
  const client = createClient();
  const observer = observe(
    client,
    ['safe-read'],
    vi.fn().mockRejectedValue(failure),
    { meta: { feedback: 'automatic' } },
  );

  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(failure);

  expect(failure.kind).toBe('unexpected');
  expect(notifications()).toHaveLength(1);
  expect(notifications()[0]).toMatchObject({
    type: 'error',
    title: 'Không thể hoàn tất yêu cầu',
    message: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
  });
  expect(JSON.stringify(notifications())).not.toContain(failure.title);
  expect(JSON.stringify(notifications())).not.toContain(failure.detail);
});

test('Axios cancellation rejects once without retrying or notifying', async () => {
  const client = createClient();
  const canceled = new CanceledError('Canceled read');
  const queryFn = vi.fn().mockRejectedValue(canceled);
  const observer = observe(client, ['axios-cancellation'], queryFn);

  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(canceled);

  expect(queryFn).toHaveBeenCalledTimes(1);
  expect(notifications()).toEqual([]);
});

test('cancelQueries aborts a pending active fetch without a false failure toast', async () => {
  const client = createClient();
  const queryKey = ['query-cancellation'];
  observe(client, queryKey, vi.fn().mockResolvedValue('cached'));
  let signal!: AbortSignal;
  const queryFn = vi.fn(
    ({ signal: requestSignal }: { signal: AbortSignal }) => {
      signal = requestSignal;

      return new Promise<string>(() => undefined);
    },
  );
  const pending = client.fetchQuery({ queryKey, queryFn, staleTime: 0 });

  await client.cancelQueries({ queryKey });

  // Cancellation reverts to the previous data instead of rejecting.
  await expect(pending).resolves.toBe('cached');

  expect(signal.aborted).toBe(true);
  expect(queryFn).toHaveBeenCalledTimes(1);
  expect(notifications()).toEqual([]);
});

test('an identical refetch failure after dismissal produces a new notification', async () => {
  const client = createClient();
  const observer = observe(
    client,
    ['repeat-read'],
    vi.fn().mockRejectedValue(failure),
  );
  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(failure);
  const first = notifications()[0];
  useNotifications.getState().dismissNotification(first.id);
  expect(notifications()).toEqual([]);

  await expect(observer.refetch({ throwOnError: true })).rejects.toBe(failure);

  expect(notifications()).toHaveLength(1);
  expect(notifications()[0]).toMatchObject({
    type: first.type,
    title: first.title,
    message: first.message,
    resource: first.resource,
  });
  expect(notifications()[0].id).not.toBe(first.id);
});

test.each([
  ['actor-a', 'v2', 1],
  ['actor-a', 'v1', 0],
  ['actor-b', 'v2', 0],
])(
  'session scope accepts actor %s revision %s with %s toast',
  async (actorId, revision, count) => {
    useNotifications.getState().setSessionScope('actor-a', 'v2');
    const client = createClient();
    const observer = observe(
      client,
      ['actor', actorId, revision, 'properties'],
      vi.fn().mockRejectedValue(failure),
    );

    await expect(observer.refetch({ throwOnError: true })).rejects.toBe(
      failure,
    );

    expect(notifications()).toHaveLength(count);
    if (count) expect(notifications()[0].actorId).toBe('actor-a');
  },
);

test.each([
  ['actor-b', 'v1'],
  ['actor-a', 'v2'],
  [null, undefined],
])(
  'pending actor reads skip feedback after switching scope to %s revision %s',
  async (actorId, revision) => {
    useNotifications.getState().setSessionScope('actor-a', 'v1');
    const client = createClient();
    const terminalError = toApiError(403, null);
    let rejectRead!: (error: unknown) => void;
    const observer = observe(
      client,
      ['actor', 'actor-a', 'v1', 'pending'],
      () =>
        new Promise<string>((_resolve, reject) => {
          rejectRead = reject;
        }),
    );
    const pending = observer.refetch({ throwOnError: true });
    const rejection = (async () => {
      await expect(pending).rejects.toBe(terminalError);
    })();
    useNotifications.getState().setSessionScope(actorId, revision);
    rejectRead(terminalError);
    await rejection;

    expect(notifications()).toEqual([]);
  },
);

test('aggregate feedback ownership suppresses every matching read and preserves the aggregate rejection', async () => {
  const client = createClient();
  const first = observe(
    client,
    ['aggregate', 'access'],
    vi.fn().mockRejectedValue(failure),
  );
  const second = observe(
    client,
    ['aggregate', 'details'],
    vi.fn().mockRejectedValue(failure),
  );

  await expect(
    withQueryFeedbackOwner(
      client,
      (query) => query.queryKey[0] === 'aggregate',
      async () => {
        const results = await Promise.allSettled([
          first.refetch({ throwOnError: true }),
          second.refetch({ throwOnError: true }),
        ]);
        expect(results).toEqual([
          { status: 'rejected', reason: failure },
          { status: 'rejected', reason: failure },
        ]);
        expect(notifications()).toEqual([]);
        throw failure;
      },
    ),
  ).rejects.toBe(failure);

  expect(notifications()).toEqual([]);
});

test.each(['success', 'failure'])(
  'feedback ownership is released after aggregate %s',
  async (outcome) => {
    const client = createClient();
    const observer = observe(
      client,
      ['owned-read'],
      vi.fn().mockRejectedValue(failure),
    );
    const owned = withQueryFeedbackOwner(
      client,
      (query) => query.queryKey[0] === 'owned-read',
      async () => {
        await expect(observer.refetch({ throwOnError: true })).rejects.toBe(
          failure,
        );
        expect(notifications()).toEqual([]);
        if (outcome === 'failure') throw failure;

        return 'aggregate handled';
      },
    );

    if (outcome === 'failure') {
      await expect(owned).rejects.toBe(failure);
    } else {
      await expect(owned).resolves.toBe('aggregate handled');
    }

    await expect(observer.refetch({ throwOnError: true })).rejects.toBe(
      failure,
    );

    expect(notifications()).toHaveLength(1);
  },
);

test('ownership does not suppress unrelated reads or matching reads on another client', async () => {
  const client = createClient();
  const otherClient = createClient();
  const unrelated = observe(
    client,
    ['unrelated-read'],
    vi.fn().mockRejectedValue(failure),
  );
  const other = observe(
    otherClient,
    ['owned-read'],
    vi.fn().mockRejectedValue(failure),
  );

  await withQueryFeedbackOwner(
    client,
    (query) => query.queryKey[0] === 'owned-read',
    async () => {
      await expect(unrelated.refetch({ throwOnError: true })).rejects.toBe(
        failure,
      );
      await expect(other.refetch({ throwOnError: true })).rejects.toBe(failure);
    },
  );

  expect(notifications()).toHaveLength(2);
  expect(notifications().map((item) => item.resource)).toEqual([
    client.getQueryCache().find({ queryKey: ['unrelated-read'] })?.queryHash,
    otherClient.getQueryCache().find({ queryKey: ['owned-read'] })?.queryHash,
  ]);
});

test.each([
  ['TanStack', new CancelledError({})],
  ['Axios', new CanceledError('Child query unmounted')],
])(
  'invalidateQueriesAndWait ignores %s cancellation and invalidates only exact matching keys',
  async (_source, canceled) => {
    const client = createClient();
    const canceledKey = ['refresh', 'child'];
    const remainingKey = ['refresh', 'child', 'details'];
    client.setQueryData(canceledKey, 'cached');
    client.setQueryData(remainingKey, 'cached');
    client.setQueryData(['unrelated'], 'cached');
    const canceledRead = deferred<void>();
    const remainingRead = deferred<void>();
    const invalidate = vi
      .spyOn(client, 'invalidateQueries')
      .mockReturnValueOnce(canceledRead.promise)
      .mockReturnValueOnce(remainingRead.promise);
    const settled = vi.fn();
    const pending = invalidateQueriesAndWait(
      client,
      (query) => query.queryKey[0] === 'refresh',
    );
    const completion = pending.then(settled, settled);

    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenNthCalledWith(
      1,
      { queryKey: canceledKey, exact: true },
      { throwOnError: true },
    );
    expect(invalidate).toHaveBeenNthCalledWith(
      2,
      { queryKey: remainingKey, exact: true },
      { throwOnError: true },
    );
    canceledRead.reject(canceled);
    await flushReactions();
    expect(settled).not.toHaveBeenCalled();

    remainingRead.resolve(undefined);
    await expect(pending).resolves.toBeUndefined();
    await completion;

    expect(settled).toHaveBeenCalledTimes(1);
    expect(notifications()).toEqual([]);
  },
);

test('invalidateQueriesAndWait rejects the first real error only after all reads settle', async () => {
  const client = createClient();
  ['canceled', 'late-failure', 'last-failure'].forEach((name) =>
    client.setQueryData<string>(['refresh', name], 'cached'),
  );
  const canceledRead = deferred<void>();
  const lateRead = deferred<void>();
  const lastRead = deferred<void>();
  vi.spyOn(client, 'invalidateQueries')
    .mockReturnValueOnce(canceledRead.promise)
    .mockReturnValueOnce(lateRead.promise)
    .mockReturnValueOnce(lastRead.promise);
  const settled = vi.fn();
  const pending = invalidateQueriesAndWait(
    client,
    (query) => query.queryKey[0] === 'refresh',
  );
  const completion = pending.then(settled, settled);

  canceledRead.reject(new CancelledError({}));
  await flushReactions();
  expect(settled).not.toHaveBeenCalled();

  lateRead.reject(failure);
  await flushReactions();
  expect(settled).not.toHaveBeenCalled();

  lastRead.reject(toApiError(403, null));
  await expect(pending).rejects.toBe(failure);
  await completion;

  expect(settled).toHaveBeenCalledTimes(1);
  expect(settled).toHaveBeenCalledWith(failure);
  expect(notifications()).toEqual([]);
});

test.each([
  ['TanStack', new CancelledError({})],
  ['Axios', new CanceledError('Child query unmounted')],
])(
  'ownership survives an early %s cancellation and suppresses a late active read failure until every read settles',
  async (_source, canceled) => {
    const client = createClient();
    const canceledRead = deferred<string>();
    const lateRead = deferred<string>();
    const lastRead = deferred<string>();
    const lateError = toApiError(403, null);
    const canceledFn = vi.fn(() => canceledRead.promise);
    const lateFn = vi.fn(() => lateRead.promise);
    const lastFn = vi.fn(() => lastRead.promise);
    observe(client, ['owned-refresh', 'child'], canceledFn);
    observe(client, ['owned-refresh', 'late'], lateFn);
    observe(client, ['owned-refresh', 'last'], lastFn);
    const addNotification = vi.spyOn(
      useNotifications.getState(),
      'addNotification',
    );
    const settled = vi.fn();

    const predicate = (query: { queryKey: QueryKey }) =>
      query.queryKey[0] === 'owned-refresh';

    const pending = withQueryFeedbackOwner(client, predicate, () =>
      invalidateQueriesAndWait(client, predicate),
    );
    const completion = pending.then(settled, settled);

    expect(canceledFn).toHaveBeenCalledTimes(1);
    expect(lateFn).toHaveBeenCalledTimes(1);
    expect(lastFn).toHaveBeenCalledTimes(1);
    canceledRead.reject(canceled);
    await flushReactions();
    expect(settled).not.toHaveBeenCalled();
    expect(addNotification).not.toHaveBeenCalled();

    lateRead.reject(lateError);
    await flushReactions();
    expect(
      client.getQueryCache().find({ queryKey: ['owned-refresh', 'late'] })
        ?.state.error,
    ).toBe(lateError);
    expect(settled).not.toHaveBeenCalled();
    expect(addNotification).not.toHaveBeenCalled();
    expect(notifications()).toEqual([]);

    lastRead.resolve('refreshed');
    await expect(pending).rejects.toBe(lateError);
    await completion;

    expect(settled).toHaveBeenCalledTimes(1);
    expect(addNotification).not.toHaveBeenCalled();
    expect(notifications()).toEqual([]);
    expect(useNotifications.getState().queue).toEqual([]);
  },
);

test('invalidateQueriesAndWait preserves the single transient retry for an active read', async () => {
  const client = createClient();
  const queryFn = vi
    .fn()
    .mockRejectedValueOnce(toApiError(null, null))
    .mockResolvedValueOnce('recovered');
  const queryKey = ['refresh-retry'];
  observe(client, queryKey, queryFn);

  await expect(
    invalidateQueriesAndWait(
      client,
      (query) => query.queryKey[0] === 'refresh-retry',
    ),
  ).resolves.toBeUndefined();

  expect(queryFn).toHaveBeenCalledTimes(2);
  expect(client.getQueryData(queryKey)).toBe('recovered');
  expect(notifications()).toEqual([]);
});
