import { afterEach, expect, test } from 'vitest';

import { fixtureActors } from '@/lib/session/fixture-actors';
import { parseCurrentActor } from '@/lib/session/session-contract';
import { normalizeBearerTokens } from '@/lib/session/token-store';

import { resetMockSession } from './handlers';

const request = (path: string, options?: RequestInit) =>
  fetch(`http://localhost${path}`, options);

afterEach(() => resetMockSession());

test('models an anonymous, authenticated, and signed-out mock session', async () => {
  expect((await request('/api/v1/users/me')).status).toBe(401);

  const rejected = await request('/api/v1/users/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@local', password: 'incorrect' }),
    headers: { 'Content-Type': 'application/json' },
  });
  expect(rejected.status).toBe(401);

  for (const [email, expectedRole] of [
    ['owner@local', 'Owner'],
    ['manager@local', 'Manager'],
    ['cashier@local', 'CashierAccountant'],
  ] as const) {
    const signedIn = await request('/api/v1/users/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'demo' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const tokens = normalizeBearerTokens(await signedIn.json());
    expect(tokens.accessToken).toBe(`access-token-${expectedRole}`);
    const current = await request('/api/v1/users/me', {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    const actor = await current.json();
    expect(parseCurrentActor(actor)).toEqual(fixtureActors[expectedRole]);
    expect(actor).not.toHaveProperty('roles');
    expect(actor).not.toHaveProperty('capabilities');
    const refreshed = await request('/api/v1/users/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(normalizeBearerTokens(await refreshed.json())).toEqual(tokens);
    resetMockSession();
  }

  await request('/api/v1/users/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@local', password: 'demo' }),
    headers: { 'Content-Type': 'application/json' },
  });
  await request('/api/v1/users/logout', {
    method: 'POST',
    headers: { Authorization: 'Bearer access-token-Owner' },
  });
  expect((await request('/api/v1/users/me')).status).toBe(401);
});
