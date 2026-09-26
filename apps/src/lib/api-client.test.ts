import { HttpResponse, http } from 'msw';
import { expect, test, vi } from 'vitest';

import { server } from '@/testing/mocks/server';

import { createHttpClient } from './api-client';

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
