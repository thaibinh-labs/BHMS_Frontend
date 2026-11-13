import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { clearOperationalFilters } from '@/components/data-display/operational-filters';
import { actorQueryKey, type QueryActor } from '@/lib/query-keys';
import { view, screen, userEvent, waitFor } from '@/testing/test-utils';

import { fixtureActors } from './fixture-actors';
import { SessionCacheBoundary } from './session-cache-boundary';
import type { CurrentActor, SessionPort } from './session-contract';
import { SessionProvider, useSession } from './session-provider';

// lib cannot import feature factories; these mirror the Audit descriptor shape.
const auditKeys = {
  filterOptions: (actor: QueryActor, propertyId: string | null) =>
    actorQueryKey(actor, {
      module: 'audit',
      resource: 'filter-options',
      propertyId,
    }),
  detail: (actor: QueryActor, propertyId: string | null, eventId: string) =>
    actorQueryKey(actor, {
      module: 'audit',
      resource: 'detail',
      propertyId,
      eventId,
    }),
};

let unmountCurrent: (() => void) | undefined;

const Controls = () => {
  const session = useSession();

  return (
    <>
      <p>{session.actor?.displayName ?? 'anonymous'}</p>
      <button onClick={() => void session.revalidateActor()}>Revalidate</button>
      <button onClick={() => void session.signOut()}>Logout</button>
    </>
  );
};

const mount = (
  getActor: () => Promise<CurrentActor | null>,
  actor = fixtureActors.Owner,
) => {
  const client = new QueryClient();
  client.setQueryData(
    ['actor', actor.id, actor.accessVersion, 'private'],
    'private',
  );
  client.setQueryData(
    ['actor', actor.id, 'older-revision', 'private'],
    'older',
  );
  client.setQueryData(['public'], 'public');
  client.setQueryData(auditKeys.filterOptions(actor, null), 'audit metadata');
  client.setQueryData(
    auditKeys.detail(actor, null, '50000000-0000-4000-8000-000000000001'),
    'audit evidence',
  );
  const port: SessionPort = {
    restore: async () => actor,
    getCurrentActor: getActor,
    signIn: async () => actor,
    signOut: async () => undefined,
  };
  unmountCurrent = view(
    <QueryClientProvider client={client}>
      <SessionProvider port={port}>
        <SessionCacheBoundary />
        <Controls />
      </SessionProvider>
    </QueryClientProvider>,
  ).unmount;

  return client;
};

test('logout cancels pending actor reads and removes all actor-owned revisions while retaining public data', async () => {
  const client = mount(async () => fixtureActors.Owner);
  await screen.findByText(fixtureActors.Owner.displayName);
  const canceled = vi.fn();
  const pending = client
    .fetchQuery({
      queryKey: [
        'actor',
        fixtureActors.Owner.id,
        fixtureActors.Owner.accessVersion,
        'pending',
      ],
      queryFn: ({ signal }) =>
        new Promise((_resolve, reject) =>
          signal.addEventListener('abort', () => {
            canceled();
            reject(new Error('aborted'));
          }),
        ),
    })
    .catch(() => undefined);
  await userEvent.click(screen.getByText('Logout'));
  await screen.findByText('anonymous');
  await pending;
  await waitFor(() =>
    expect(
      client
        .getQueryCache()
        .findAll({ queryKey: ['actor', fixtureActors.Owner.id] }),
    ).toHaveLength(0),
  );
  expect(canceled).toHaveBeenCalledOnce();
  expect(client.getQueryData(['public'])).toBe('public');
  expect(
    client.getQueryData(
      auditKeys.detail(
        fixtureActors.Owner,
        null,
        '50000000-0000-4000-8000-000000000001',
      ),
    ),
  ).toBeUndefined();
});

test('account replacement removes prior actor data and stale actor revalidation cannot restore a logged-out session', async () => {
  const client = mount(async () => fixtureActors.Manager);
  await screen.findByText(fixtureActors.Owner.displayName);
  await userEvent.click(screen.getByText('Revalidate'));
  await screen.findByText(fixtureActors.Manager.displayName);
  await waitFor(() =>
    expect(
      client
        .getQueryCache()
        .findAll({ queryKey: ['actor', fixtureActors.Owner.id] }),
    ).toHaveLength(0),
  );
  unmountCurrent?.();
  let resolve!: (actor: CurrentActor) => void;
  mount(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  await screen.findByText(fixtureActors.Owner.displayName);
  await userEvent.click(screen.getByText('Revalidate'));
  await userEvent.click(screen.getByText('Logout'));
  resolve(fixtureActors.Owner);
  await screen.findByText('anonymous');
});

test('filter reset retains selected and global Property context', () => {
  expect(
    clearOperationalFilters(
      new URLSearchParams('propertyId=P&q=test&page=3&status=active'),
      false,
    ).toString(),
  ).toBe('propertyId=P');
  expect(
    clearOperationalFilters(
      new URLSearchParams('scope=all&q=test'),
      false,
    ).toString(),
  ).toBe('scope=all');
});

test('revision cleanup treats colon-containing access revisions as opaque', async () => {
  const initial = {
    ...fixtureActors.Owner,
    accessVersion: 'opaque:revision:1',
  };
  const client = mount(
    async () => ({ ...initial, accessVersion: 'opaque:revision:2' }),
    initial,
  );
  await screen.findByText(initial.displayName);
  await userEvent.click(screen.getByRole('button', { name: 'Revalidate' }));
  await waitFor(() =>
    expect(
      client.getQueryData([
        'actor',
        initial.id,
        initial.accessVersion,
        'private',
      ]),
    ).toBeUndefined(),
  );
  expect(client.getQueryData(['public'])).toBe('public');
  expect(
    client.getQueryData(auditKeys.filterOptions(initial, null)),
  ).toBeUndefined();
  expect(
    client.getQueryData(
      auditKeys.detail(initial, null, '50000000-0000-4000-8000-000000000001'),
    ),
  ).toBeUndefined();
});
