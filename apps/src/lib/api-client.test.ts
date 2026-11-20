import { HttpResponse, http } from 'msw';
import { expect, test, vi } from 'vitest';

import type { Language } from '@/lib/i18n/language';
import { server } from '@/testing/mocks/server';

import { createHttpClient } from './api-client';

test('lossless responses preserve numeric tokens and normalize error responses', async () => {
  server.use(
    http.get(
      '*/room-precision',
      () =>
        new HttpResponse('{"rent":9223372036854775807,"area":1.25}', {
          headers: { 'Content-Type': 'application/json' },
        }),
    ),
    http.post('*/room-precision', () =>
      HttpResponse.json(
        { code: 'duplicate_resource', title: 'Duplicate' },
        { status: 409 },
      ),
    ),
  );
  const client = createHttpClient();
  await expect(
    client.get('/room-precision', { lossless: true }),
  ).resolves.toEqual({ rent: '9223372036854775807', area: '1.25' });
  await expect(
    client.post('/room-precision', {}, { lossless: true }),
  ).rejects.toMatchObject({ kind: 'duplicate-conflict', status: 409 });
});

test('lossless requests retain exact rent and retry with the same parser after authentication recovery', async () => {
  let attempts = 0;
  let sent: unknown;
  server.use(
    http.post('*/room-write', async ({ request }) => {
      attempts++;
      sent = await request.json();
      if (attempts === 1) return new HttpResponse(null, { status: 401 });

      return new HttpResponse('{"currentRentalAmount":9223372036854775807}', {
        headers: { 'Content-Type': 'application/json' },
      });
    }),
  );
  const client = createHttpClient({
    refreshBearerToken: async () => 'new-token',
  });
  await expect(
    client.post(
      '/room-write',
      { currentRentalAmount: '9223372036854775807' },
      { lossless: true },
    ),
  ).resolves.toEqual({ currentRentalAmount: '9223372036854775807' });
  expect(sent).toEqual({ currentRentalAmount: '9223372036854775807' });
  expect(attempts).toBe(2);
});

test('preserves rate-limit timing without retrying a command or refreshing the session', async () => {
  const requests = vi.fn();
  const refreshBearerToken = vi.fn();
  server.use(
    http.post('*/limited-command', () => {
      requests();

      return HttpResponse.json(
        { status: 429 },
        { status: 429, headers: { 'Retry-After': '45' } },
      );
    }),
  );
  await expect(
    createHttpClient({ refreshBearerToken }).post('/limited-command', {}),
  ).rejects.toMatchObject({
    kind: 'rate-limited',
    status: 429,
    retryAfterSeconds: 45,
  });
  expect(requests).toHaveBeenCalledOnce();
  expect(refreshBearerToken).not.toHaveBeenCalled();
});

test('refreshes once and retries a protected request after a 401 response', async () => {
  let token = 'expired-token';
  const refreshBearerToken = vi.fn(async () => {
    token = 'refreshed-token';

    return token;
  });

  server.use(
    http.get('*/protected-resource', ({ request }) => {
      if (request.headers.get('authorization') === 'Bearer refreshed-token') {
        return HttpResponse.json({ ok: true });
      }

      return HttpResponse.json(
        { title: 'Authentication is required.' },
        { status: 401 },
      );
    }),
  );

  const client = createHttpClient({
    getBearerToken: async () => token,
    refreshBearerToken,
  });

  await expect(
    client.get<{ ok: boolean }>('/protected-resource'),
  ).resolves.toEqual({
    ok: true,
  });
  expect(refreshBearerToken).toHaveBeenCalledTimes(1);
});

test('notifies the session once when refresh cannot recover a 401 response', async () => {
  const onAuthenticationLost = vi.fn();

  server.use(
    http.get('*/unrecoverable-resource', () =>
      HttpResponse.json(
        { title: 'Authentication is required.' },
        { status: 401 },
      ),
    ),
  );

  const client = createHttpClient({
    getBearerToken: async () => 'expired-token',
    refreshBearerToken: async () => null,
    onAuthenticationLost,
  });

  await expect(client.get('/unrecoverable-resource')).rejects.toMatchObject({
    kind: 'authentication-required',
    status: 401,
  });
  expect(onAuthenticationLost).toHaveBeenCalledTimes(1);
});

test('does not refresh a second time when the retried request is still unauthorized', async () => {
  const refreshBearerToken = vi.fn().mockResolvedValue('refreshed-token');
  const requests = vi.fn();
  server.use(
    http.get('*/api/v1/users/me', () => {
      requests();

      return new HttpResponse(null, { status: 401 });
    }),
  );
  const client = createHttpClient({
    getBearerToken: async () => 'expired-token',
    refreshBearerToken,
  });
  await expect(client.get('/api/v1/users/me')).rejects.toMatchObject({
    status: 401,
  });
  expect(refreshBearerToken).toHaveBeenCalledTimes(1);
  expect(requests).toHaveBeenCalledTimes(2);
});

test.each(['/api/v1/users/login', '/api/v1/users/refresh'])(
  'does not attempt token recovery for %s',
  async (path) => {
    const refreshBearerToken = vi.fn();
    server.use(
      http.post(`*${path}`, () => new HttpResponse(null, { status: 401 })),
    );
    const client = createHttpClient({ refreshBearerToken });
    await expect(client.post(path, {})).rejects.toMatchObject({ status: 401 });
    expect(refreshBearerToken).not.toHaveBeenCalled();
  },
);

test('each dispatch reads the selected language for anonymous and authenticated clients', async () => {
  let language: Language = 'vi';
  const received: (string | null)[] = [];
  server.use(
    http.get('*/language-probe', ({ request }) => {
      received.push(request.headers.get('Accept-Language'));

      return HttpResponse.json({ ok: true });
    }),
  );
  const anonymous = createHttpClient({}, () => language);
  const authenticated = createHttpClient(
    { getBearerToken: async () => 'synthetic-token' },
    () => language,
  );
  await anonymous.get('/language-probe');
  await authenticated.get('/language-probe');
  language = 'en';
  await anonymous.get('/language-probe');
  await authenticated.get('/language-probe');
  expect(received).toEqual(['vi', 'vi', 'en', 'en']);
});

test('authentication retry reads the current language and retains correlation identity', async () => {
  let language: Language = 'vi';
  const received: { language: string | null; correlation: string | null }[] =
    [];
  server.use(
    http.post('*/language-retry', ({ request }) => {
      received.push({
        language: request.headers.get('Accept-Language'),
        correlation: request.headers.get('X-Correlation-ID'),
      });

      return received.length === 1
        ? new HttpResponse(null, { status: 401 })
        : HttpResponse.json({ ok: true });
    }),
  );
  const client = createHttpClient(
    {
      refreshBearerToken: async () => {
        language = 'en';

        return 'new-synthetic-token';
      },
    },
    () => language,
  );
  await client.post('/language-retry', {});
  expect(received.map((item) => item.language)).toEqual(['vi', 'en']);
  expect(received[0].correlation).toBeTruthy();
  expect(received[1].correlation).toBe(received[0].correlation);
});

// jsdom's intercepted XHR ignores timeouts, so this drives the same no-response failure a timeout produces.
test('a refresh that ends without a response fails waiting requests as transient', async () => {
  server.use(
    http.get('*/stalled-read', () => new HttpResponse(null, { status: 401 })),
    http.post('*/stalled-refresh', () => HttpResponse.error()),
  );
  const refreshClient = createHttpClient();
  const client = createHttpClient({
    refreshBearerToken: () => refreshClient.post('/stalled-refresh'),
  });

  await expect(client.get('/stalled-read')).rejects.toMatchObject({
    status: null,
    kind: 'unexpected',
  });
});

const tokenSession = (initial: string) => {
  const store = { token: initial as string | null };

  return {
    store,
    getBearerToken: async () => store.token,
  };
};

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));

  return { promise, resolve };
};

test('T1: a stale 401 after another sign-in keeps the new session', async () => {
  server.use(
    http.get('*/owned-read', () => new HttpResponse(null, { status: 401 })),
  );
  const session = tokenSession('token-a');
  const refresh = deferred<string | null>();
  const onAuthenticationLost = vi.fn();
  const refreshBearerToken = vi.fn(() => refresh.promise);
  const client = createHttpClient({
    getBearerToken: session.getBearerToken,
    refreshBearerToken,
    onAuthenticationLost,
  });

  const read = client.get('/owned-read');
  await vi.waitFor(() => expect(refreshBearerToken).toHaveBeenCalled());
  session.store.token = 'token-b';
  refresh.resolve(null);

  await expect(read).rejects.toMatchObject({ status: 401 });
  expect(session.store.token).toBe('token-b');
  expect(onAuthenticationLost).not.toHaveBeenCalled();
});

test('T2: a 401 after rotation retries with the new token and refreshes once', async () => {
  const rotated = deferred<void>();
  const seen: string[] = [];
  server.use(
    http.get('*/rotating/:name', async ({ params, request }) => {
      const authorization = request.headers.get('Authorization') ?? '';
      seen.push(`${params.name} ${authorization}`);
      if (authorization === 'Bearer token-y') return HttpResponse.json('ok');
      if (params.name === 'second') await rotated.promise;

      return new HttpResponse(null, { status: 401 });
    }),
  );
  const session = tokenSession('token-x');
  const refreshBearerToken = vi.fn(async () => {
    session.store.token = 'token-y';

    return 'token-y';
  });
  const client = createHttpClient({
    getBearerToken: session.getBearerToken,
    refreshBearerToken,
  });

  const second = client.get('/rotating/second');
  await expect(client.get('/rotating/first')).resolves.toBe('ok');
  rotated.resolve();

  await expect(second).resolves.toBe('ok');
  expect(refreshBearerToken).toHaveBeenCalledTimes(1);
  expect(seen).toContain('second Bearer token-y');
});

test('T3: logout with an expired access token refreshes once and ends the server session', async () => {
  let logouts = 0;
  server.use(
    http.post('*/api/v1/users/logout', () =>
      ++logouts === 1
        ? new HttpResponse(null, { status: 401 })
        : new HttpResponse(null, { status: 204 }),
    ),
  );
  const refreshBearerToken = vi.fn(async () => 'fresh-token');
  const client = createHttpClient({ refreshBearerToken });

  await expect(client.post('/api/v1/users/logout', {})).resolves.toBeFalsy();
  expect(refreshBearerToken).toHaveBeenCalledTimes(1);
  expect(logouts).toBe(2);
});

test('T3: logout rejects when the refresh also fails, so the shell can warn', async () => {
  server.use(
    http.post(
      '*/api/v1/users/logout',
      () => new HttpResponse(null, { status: 401 }),
    ),
  );
  const client = createHttpClient({ refreshBearerToken: async () => null });

  await expect(client.post('/api/v1/users/logout', {})).rejects.toMatchObject({
    status: 401,
  });
});

test('session routes skip refresh even with a query string', async () => {
  server.use(
    http.post('*/api/v1/users/login', () =>
      HttpResponse.json({ code: 'authentication_required' }, { status: 401 }),
    ),
  );
  const refreshBearerToken = vi.fn();
  const client = createHttpClient({ refreshBearerToken });

  await expect(
    client.post('/api/v1/users/login?useCookies=false', {}),
  ).rejects.toMatchObject({ status: 401 });
  expect(refreshBearerToken).not.toHaveBeenCalled();
});

test('delete sends the query string and a download returns the file data', async () => {
  server.use(
    http.delete('*/file-delete', ({ request }) =>
      HttpResponse.json({
        version: new URL(request.url).searchParams.get('version'),
      }),
    ),
    http.get(
      '*/file-download',
      () =>
        new HttpResponse(new Uint8Array([1, 2, 3]), {
          headers: { 'Content-Type': 'image/png' },
        }),
    ),
  );
  const client = createHttpClient();

  await expect(
    client.delete('/file-delete', { params: { version: 7 } }),
  ).resolves.toEqual({ version: '7' });
  const data = await client.download('/file-download');
  expect(data.size).toBe(3);
  expect(data.type).toBe('image/png');
});

test('a failed download still normalizes its problem body', async () => {
  let accept: string | null = null;
  server.use(
    http.get('*/file-missing', ({ request }) => {
      accept = request.headers.get('Accept');

      return HttpResponse.json(
        { code: 'resource_not_found', title: 'Missing' },
        { status: 404 },
      );
    }),
  );
  const client = createHttpClient();

  await expect(client.download('/file-missing')).rejects.toMatchObject({
    status: 404,
    code: 'resource_not_found',
  });
  expect(accept).toBe('*/*');
});
