import { afterEach, expect, test } from 'vitest';

import { resetMockSession } from './handlers';

const request = (path: string, options?: RequestInit) =>
  fetch(`http://localhost${path}`, options);

afterEach(() => resetMockSession());

test('models an anonymous, authenticated, and signed-out mock session', async () => {
  expect(await (await request('/api/v1/session/current')).json()).toBeNull();

  const rejected = await request('/api/v1/session/sign-in', {
    method: 'POST',
    body: JSON.stringify({ username: 'owner', password: 'incorrect' }),
    headers: { 'Content-Type': 'application/json' },
  });
  expect(rejected.status).toBe(401);

  for (const [username, expectedRole] of [
    ['owner', 'Owner'],
    ['manager', 'Manager'],
    ['cashier', 'Cashier'],
  ] as const) {
    const signedIn = await request('/api/v1/session/sign-in', {
      method: 'POST',
      body: JSON.stringify({ username, password: 'demo' }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect((await signedIn.json()).role).toBe(expectedRole);
    expect((await (await request('/api/v1/session/current')).json()).role).toBe(
      expectedRole,
    );
    resetMockSession();
  }

  await request('/api/v1/session/sign-out', { method: 'POST' });
  expect(await (await request('/api/v1/session/current')).json()).toBeNull();
});
