import { afterEach, expect, test } from 'vitest';

import { resetMockSession } from './handlers';

const request = (path: string, options?: RequestInit) =>
  fetch(`http://localhost${path}`, options);

afterEach(() => resetMockSession());

test('models an anonymous, authenticated, and signed-out mock session', async () => {
  expect((await request('/api/Users/me')).status).toBe(401);

  const rejected = await request('/api/Users/login', {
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
    const signedIn = await request('/api/Users/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: 'demo' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const tokens = await signedIn.json();
    expect(tokens.accessToken).toBe(`access-token-${expectedRole}`);
    const current = await request('/api/Users/me', {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    expect((await current.json()).roles).toContain(expectedRole);
    resetMockSession();
  }

  await request('/api/Users/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'owner@local', password: 'demo' }),
    headers: { 'Content-Type': 'application/json' },
  });
  await request('/api/Users/logout', {
    method: 'POST',
    headers: { Authorization: 'Bearer access-token-Owner' },
  });
  expect((await request('/api/Users/me')).status).toBe(401);
});
