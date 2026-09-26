import { afterEach, expect, test, vi } from 'vitest';

import {
  createHttpSessionPort,
  type SessionHttpClient,
} from './http-session-port';
import type { CurrentActor } from './session-contract';
import { tokenStore } from './token-store';

const actor: CurrentActor = {
  id: 'user-1',
  displayName: 'owner@local',
  roles: ['Owner'],
  capabilities: ['property.read'],
  isActive: true,
};

const tokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  tokenType: 'Bearer',
  expiresIn: 3600,
};

afterEach(() => tokenStore.clear());

test('signs in with backend credentials, stores tokens, then loads the actor', async () => {
  const client: SessionHttpClient = {
    get: vi.fn().mockResolvedValue(actor),
    post: vi.fn(),
  };
  const anonymousClient: SessionHttpClient = {
    get: vi.fn(),
    post: vi.fn().mockResolvedValue(tokens),
  };
  const port = createHttpSessionPort(client, anonymousClient);

  await expect(
    port.signIn({ email: 'owner@local', password: 'demo' }),
  ).resolves.toEqual(actor);

  expect(anonymousClient.post).toHaveBeenCalledWith('/api/Users/login', {
    email: 'owner@local',
    password: 'demo',
  });
  expect(client.get).toHaveBeenCalledWith('/api/Users/me');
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
