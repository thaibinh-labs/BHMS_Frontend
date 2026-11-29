import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import * as React from 'react';

import { createApiError } from '@/lib/api-error';
import { fixtureActors } from '@/lib/session/fixture-actors';

import { useWriteCommand, type AuthorityRule } from './write-command';

const actor = fixtureActors.Manager;
const access = {
  propertyId: 'p1',
  role: 'Manager',
  effectiveCapabilities: ['contract.manage'],
  accessVersion: actor.accessVersion,
  hasGlobalAccess: false,
};
const revalidateAuthority = vi.fn();
const invalidate = vi.fn();
const notify = vi.fn();

vi.mock('@/lib/session/session-provider', () => ({
  useSession: () => ({
    actor,
    revalidateActor: vi.fn().mockResolvedValue(actor),
  }),
}));

vi.mock('@/lib/property-context', () => ({
  useOptionalPropertyContext: () => ({ revalidateAuthority }),
}));

vi.mock('@/lib/react-query', () => ({
  invalidateQueriesAndWait: (...args: unknown[]) => invalidate(...args),
  withQueryFeedbackOwner: (
    _client: unknown,
    _owner: unknown,
    work: () => Promise<unknown>,
  ) => work(),
}));

vi.mock('@/components/ui/notifications', async (original) => ({
  ...(await original<object>()),
  notify: vi.fn(),
  notifyApiError: (...args: unknown[]) => notify(...args),
}));

const rule: AuthorityRule = {
  property: { id: 'p1', errorScope: 'caller' },
  allows: ({ can }) => can('contract.manage'),
};

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const renderCommand = () =>
  renderHook(
    () =>
      useWriteCommand({
        resource: 'test:write',
        refreshPolicy: () => true,
      }),
    { wrapper },
  );

beforeEach(() => {
  vi.clearAllMocks();
  revalidateAuthority.mockResolvedValue({ actor, access });
  invalidate.mockResolvedValue(undefined);
});

test('a second submit while one runs is ignored', async () => {
  const { result } = renderCommand();
  let finish!: (value: string) => void;
  const work = vi.fn(
    () => new Promise<string>((resolve) => (finish = resolve)),
  );

  let first: Promise<unknown>;
  await act(async () => {
    first = result.current.run(rule, work);
    await result.current.run(rule, work);
  });
  await act(async () => {
    finish('done');
    await first;
  });

  expect(work).toHaveBeenCalledTimes(1);
  expect(result.current.phase).toBe('saved');
});

test.each([
  ['a lost capability', { ...access, effectiveCapabilities: [] }],
  ['another Property', { ...access, propertyId: 'p2' }],
  ['no access', null],
])('%s before the write blocks it as forbidden', async (_, current) => {
  revalidateAuthority.mockResolvedValue({ actor, access: current });
  const { result } = renderCommand();
  const work = vi.fn();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.run(rule, work);
  });

  expect(work).not.toHaveBeenCalled();
  expect(outcome).toMatchObject({ error: { kind: 'forbidden' } });
  expect(result.current.phase).toBe('forbidden');
  expect(result.current.blocked).toBe(true);
});

test('an unknown create outcome locks until resend repeats the same work', async () => {
  const { result } = renderCommand();
  const work = vi
    .fn()
    .mockRejectedValueOnce(createApiError('unexpected', { status: 503 }))
    .mockResolvedValueOnce('created');

  await act(async () => {
    await result.current.run(rule, work, { idempotent: true });
  });
  expect(result.current.phase).toBe('uncertain');
  expect(notify).not.toHaveBeenCalled();

  await act(async () => {
    await result.current.run(rule, work, { idempotent: true });
  });
  expect(work).toHaveBeenCalledTimes(1);

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.resend();
  });
  expect(work).toHaveBeenCalledTimes(2);
  expect(outcome).toEqual({ result: 'created' });
  expect(result.current.phase).toBe('saved');
});

test('a server failure of a versioned write is a rejection that can be retried', async () => {
  const { result } = renderCommand();
  const work = vi
    .fn()
    .mockRejectedValue(createApiError('unexpected', { status: 503 }));

  await act(async () => {
    await result.current.run(rule, work);
  });

  expect(result.current.phase).toBe('rejected');
  expect(result.current.blocked).toBe(false);
  expect(notify).toHaveBeenCalledTimes(1);
});

test('a rate-limited create waits for the retry delay', async () => {
  const { result } = renderCommand();
  const work = vi
    .fn()
    .mockRejectedValue(
      createApiError('rate-limited', { status: 429, retryAfterSeconds: 30 }),
    );

  await act(async () => {
    await result.current.run(rule, work, { idempotent: true });
  });

  expect(result.current.retrySeconds).toBe(30);
  expect(result.current.blocked).toBe(true);
});

test('quiet failures are left to the caller', async () => {
  const { result } = renderHook(
    () =>
      useWriteCommand({
        resource: 'test:write',
        refreshPolicy: () => true,
        quiet: ['validation', 'concurrency-conflict'],
      }),
    { wrapper },
  );

  await act(async () => {
    await result.current.run(rule, () =>
      Promise.reject(createApiError('concurrency-conflict', { status: 409 })),
    );
  });

  expect(result.current.error?.kind).toBe('concurrency-conflict');
  expect(notify).not.toHaveBeenCalled();
});

test('a committed write stays saved when its refresh fails', async () => {
  invalidate.mockRejectedValue(new Error('offline'));
  const { result } = renderCommand();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.run(rule, () => Promise.resolve('done'));
  });

  expect(outcome).toEqual({ result: 'done' });
  expect(result.current.phase).toBe('saved');
  expect(result.current.locked).toBe(true);
});

test('a repeatable write returns to idle and the refresh skips excluded queries', async () => {
  const { result } = renderCommand();
  const kept = { queryKey: ['kept'] };
  const left = { queryKey: ['left'] };

  await act(async () => {
    await result.current.run(rule, () => Promise.resolve('done'), {
      repeatable: true,
      exclude: (query) => query.queryKey[0] === 'left',
    });
  });

  const predicate = invalidate.mock.calls[0][1] as (query: object) => boolean;
  expect(predicate(kept)).toBe(true);
  expect(predicate(left)).toBe(false);
  expect(result.current.phase).toBe('idle');
});
