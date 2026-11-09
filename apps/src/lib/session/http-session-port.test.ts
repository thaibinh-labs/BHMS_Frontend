import { HttpResponse, http } from 'msw';
import { afterEach, expect, test, vi } from 'vitest';

import { fixtureActors } from '@/lib/session/fixture-actors';
import { server } from '@/testing/mocks/server';

import {
  createHttpSessionPort,
  createTokenRefresher,
  type SessionHttpClient,
} from './http-session-port';
import { normalizeBearerTokens, tokenStore } from './token-store';

const actor = fixtureActors.Owner;

const tokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  tokenType: 'Bearer' as const,
  expiresIn: 3600,
};

afterEach(() => tokenStore.clear());

test('signs in with backend credentials, stores tokens, then loads the actor', async () => {
  const client: SessionHttpClient = {
    get: vi.fn().mockResolvedValue(actor),
    post: vi.fn(),
  };
  const anonymousClient: SessionHttpClient = {
    get: vi.fn().mockResolvedValue(actor),
    post: vi.fn().mockResolvedValue(tokens),
  };
  const port = createHttpSessionPort(client, anonymousClient);

  await expect(
    port.signIn({ email: 'owner@local', password: 'demo' }),
  ).resolves.toEqual(actor);

  expect(anonymousClient.post).toHaveBeenCalledWith('/api/v1/users/login', {
    email: 'owner@local',
    password: 'demo',
  });
  expect(anonymousClient.get).toHaveBeenCalledWith('/api/v1/users/me', {
    headers: { Authorization: 'Bearer access-token' },
  });
  expect(client.get).not.toHaveBeenCalled();
  expect(tokenStore.read()).toEqual(tokens);
});

test('does not restore an actor without stored credentials', async () => {
  const client: SessionHttpClient = {
    get: vi.fn(),
    post: vi.fn(),
  };
  const port = createHttpSessionPort(client, client);

  await expect(port.restore()).resolves.toBeNull();
  expect(client.get).not.toHaveBeenCalled();
});

const tokenResponse = { ...tokens, tokenType: null, expiresIn: '3600' };
const input = { email: 'owner@local', password: 'demo' };

const createClients = (response: unknown = actor) => {
  const client: SessionHttpClient = {
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn().mockResolvedValue(undefined),
  };
  const anonymousClient: SessionHttpClient = {
    get: vi.fn().mockResolvedValue(response),
    post: vi.fn().mockResolvedValue(tokenResponse),
  };

  return {
    client,
    anonymousClient,
    port: createHttpSessionPort(client, anonymousClient),
  };
};

test('normalizes login tokens before storage', async () => {
  const { port } = createClients();
  await expect(port.signIn(input)).resolves.toEqual(actor);
  expect(tokenStore.read()).toEqual(tokens);
});

test.each(['restore', 'getCurrentActor'] as const)(
  '%s loads the current actor and access revision',
  async (method) => {
    const revisedActor = {
      ...actor,
      accessVersion: fixtureActors.Manager.accessVersion,
    };
    const { port } = createClients(revisedActor);
    tokenStore.write(tokens);
    await expect(port[method]()).resolves.toEqual(revisedActor);
  },
);

const invalidActors = [
  null,
  {
    id: actor.id,
    displayName: actor.displayName,
    roles: ['Owner'],
    capabilities: ['property.read'],
    isActive: true,
  },
  { ...actor, globalCapabilities: null },
  { ...actor, hasGlobalPropertyAccess: undefined },
  { ...actor, accessVersion: 'invalid-version' },
  { ...actor, id: 'invalid-id' },
  { ...actor, isActive: false },
];

test.each(['signIn', 'restore', 'getCurrentActor'] as const)(
  '%s rejects malformed or inactive actors and clears credentials',
  async (method) => {
    for (const invalidActor of invalidActors) {
      const { port } = createClients(invalidActor);
      tokenStore.write(tokens);
      const operation =
        method === 'signIn' ? port.signIn(input) : port[method]();
      await expect(operation).rejects.toThrow();
      expect(tokenStore.read()).toBeNull();
    }
  },
);

test('transient current-user failures preserve stored credentials for explicit recovery', async () => {
  const { client, port } = createClients();
  vi.mocked(client.get).mockRejectedValue(new Error('Unavailable'));
  tokenStore.write(tokens);
  await expect(port.restore()).rejects.toThrow('Unavailable');
  expect(tokenStore.read()).toEqual(tokens);
});

test('invalid login tokens clear old credentials without loading the actor', async () => {
  const { client, anonymousClient, port } = createClients();
  tokenStore.write(tokens);
  vi.mocked(anonymousClient.post).mockResolvedValue({
    ...tokenResponse,
    tokenType: 'Basic',
  });
  await expect(port.signIn(input)).rejects.toThrow(
    'Invalid bearer token response.',
  );
  expect(client.get).not.toHaveBeenCalled();
  expect(anonymousClient.get).not.toHaveBeenCalled();
  expect(tokenStore.read()).toBeNull();
});

test.each(['request failure', 'malformed response'] as const)(
  'refresh clears credentials after %s',
  async (failure) => {
    const { client, anonymousClient } = createClients();
    tokenStore.write(tokens);
    if (failure === 'request failure')
      vi.mocked(anonymousClient.post).mockRejectedValue({ status: 401 });
    else vi.mocked(anonymousClient.post).mockResolvedValue({});
    await expect(createTokenRefresher(anonymousClient)()).resolves.toBeNull();
    expect(client.get).not.toHaveBeenCalled();
    expect(tokenStore.read()).toBeNull();
  },
);

test.each([null, 429, 500, 503])(
  'refresh keeps credentials and reports the failure after status %s',
  async (status) => {
    const { client, anonymousClient } = createClients();
    tokenStore.write(tokens);
    const failure = { status };
    vi.mocked(anonymousClient.post).mockRejectedValue(failure);
    await expect(createTokenRefresher(anonymousClient)()).rejects.toBe(failure);
    expect(client.get).not.toHaveBeenCalled();
    expect(tokenStore.read()).toEqual(tokens);
  },
);

test('a transient refresh failure during an HTTP 401 retry keeps credentials', async () => {
  tokenStore.write(tokens);
  server.use(
    http.get(
      '*/api/v1/users/me',
      () => new HttpResponse(null, { status: 401 }),
    ),
    http.post(
      '*/api/v1/users/refresh',
      () => new HttpResponse(null, { status: 503 }),
    ),
  );
  await expect(createHttpSessionPort().getCurrentActor()).rejects.toMatchObject(
    { status: 503 },
  );
  expect(tokenStore.read()).toEqual(tokens);
});

test('concurrent refreshes share a single token request and persist rotated tokens', async () => {
  const { anonymousClient } = createClients();
  const refresh = createTokenRefresher(anonymousClient);
  tokenStore.write(tokens);
  const rotatedResponse = {
    ...tokenResponse,
    accessToken: 'rotated-access',
    refreshToken: 'rotated-refresh',
  };
  let resolveRefresh!: (value: unknown) => void;
  vi.mocked(anonymousClient.post).mockReturnValue(
    new Promise((resolve) => {
      resolveRefresh = resolve;
    }),
  );
  const first = refresh();
  const second = refresh();
  expect(anonymousClient.post).toHaveBeenCalledTimes(1);
  expect(anonymousClient.post).toHaveBeenCalledWith('/api/v1/users/refresh', {
    refreshToken: tokens.refreshToken,
  });
  resolveRefresh(rotatedResponse);
  await expect(Promise.all([first, second])).resolves.toEqual([
    'rotated-access',
    'rotated-access',
  ]);
  expect(tokenStore.read()).toEqual(normalizeBearerTokens(rotatedResponse));
});

test('concurrent HTTP 401 retries share the same refresh request', async () => {
  tokenStore.write(tokens);
  let resolveRefresh!: () => void;
  const refreshStarted = vi.fn();
  const refreshResponse = new Promise<void>((resolve) => {
    resolveRefresh = resolve;
  });
  server.use(
    http.get('*/api/v1/users/me', ({ request }) =>
      request.headers.get('authorization') === 'Bearer rotated-access'
        ? HttpResponse.json(actor)
        : new HttpResponse(null, { status: 401 }),
    ),
    http.post('*/api/v1/users/refresh', async () => {
      refreshStarted();
      await refreshResponse;

      return HttpResponse.json({
        ...tokenResponse,
        accessToken: 'rotated-access',
      });
    }),
  );
  const port = createHttpSessionPort();
  const currentActor = port.getCurrentActor();
  await vi.waitFor(() => expect(refreshStarted).toHaveBeenCalledTimes(1));
  const refreshedActor = port.getCurrentActor();
  resolveRefresh();
  await expect(Promise.all([currentActor, refreshedActor])).resolves.toEqual([
    actor,
    actor,
  ]);
  expect(refreshStarted).toHaveBeenCalledTimes(1);
});

test('a pending refresh cannot restore credentials after local password-change cleanup', async () => {
  const { anonymousClient, client } = createClients();
  tokenStore.write(tokens);
  let resolveRefresh!: (value: unknown) => void;
  vi.mocked(anonymousClient.post).mockReturnValue(
    new Promise((resolve) => {
      resolveRefresh = resolve;
    }),
  );
  const refreshing = createTokenRefresher(anonymousClient)();
  tokenStore.clear();
  resolveRefresh(tokenResponse);
  await expect(refreshing).resolves.toBeNull();
  expect(tokenStore.read()).toBeNull();
  expect(client.get).not.toHaveBeenCalled();
});

test('failure of an obsolete refresh cannot clear replacement-session credentials', async () => {
  const { anonymousClient } = createClients();
  tokenStore.write(tokens);
  let rejectRefresh!: (cause: Error) => void;
  vi.mocked(anonymousClient.post).mockReturnValue(
    new Promise((_, reject) => {
      rejectRefresh = reject;
    }),
  );
  const refreshing = createTokenRefresher(anonymousClient)();
  const replacement = { ...tokens, accessToken: 'replacement-session' };
  tokenStore.write(replacement);
  rejectRefresh(new Error('Obsolete refresh failed'));
  await expect(refreshing).resolves.toBeNull();
  expect(tokenStore.read()).toEqual(replacement);
});

test.each([false, true])(
  'logout always clears local credentials (request fails: %s)',
  async (fails) => {
    const { client, port } = createClients();
    tokenStore.write(tokens);
    if (fails)
      vi.mocked(client.post).mockRejectedValue(new Error('Logout failed'));
    if (fails) await expect(port.signOut()).rejects.toThrow('Logout failed');
    else await expect(port.signOut()).resolves.toBeUndefined();
    expect(client.post).toHaveBeenCalledWith('/api/v1/users/logout', {});
    expect(tokenStore.read()).toBeNull();
  },
);

test('T5: an older sign-in that finishes last leaves the newer session stored', async () => {
  const newer = { ...tokens, accessToken: 'newer-token' };
  const { port } = createClients();
  tokenStore.write(newer);

  await expect(port.signIn(input, () => false)).rejects.toThrow(
    'Session changed.',
  );
  expect(tokenStore.read()).toEqual(newer);
});

test('a rate-limited refresh is not retried until Retry-After passes', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });

  try {
    const { anonymousClient } = createClients();
    const refresh = createTokenRefresher(anonymousClient);
    tokenStore.write(tokens);
    const limited = { status: 429, retryAfterSeconds: 30 };
    vi.mocked(anonymousClient.post).mockRejectedValue(limited);

    await expect(refresh()).rejects.toBe(limited);
    await expect(refresh()).rejects.toBe(limited);
    expect(anonymousClient.post).toHaveBeenCalledTimes(1);
    expect(tokenStore.read()).toEqual(tokens);

    vi.setSystemTime(Date.now() + 31_000);
    await expect(refresh()).rejects.toBe(limited);
    expect(anonymousClient.post).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
