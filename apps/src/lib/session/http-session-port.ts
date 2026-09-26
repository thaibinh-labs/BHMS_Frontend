import {
  api,
  configureSessionAccess,
  createHttpClient,
  type RequestOptions,
} from '@/lib/api-client';

import type {
  CurrentActor,
  SessionPort,
  SignInInput,
} from './session-contract';
import { tokenStore, type BearerTokens } from './token-store';

export type SessionHttpClient = {
  get<T>(url: string, options?: RequestOptions): Promise<T>;
  post<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T>;
};

const anonymousApi = createHttpClient();
let refreshInFlight: Promise<string | null> | null = null;

const refreshBearerToken = () => {
  if (refreshInFlight) return refreshInFlight;

  const tokens = tokenStore.read();
  if (!tokens) return Promise.resolve(null);

  refreshInFlight = anonymousApi
    .post<BearerTokens>('/api/Users/refresh', {
      refreshToken: tokens.refreshToken,
    })
    .then((refreshedTokens) => {
      tokenStore.write(refreshedTokens);
      return refreshedTokens.accessToken;
    })
    .catch(() => {
      tokenStore.clear();
      return null;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
};

configureSessionAccess({
  getBearerToken: async () => tokenStore.read()?.accessToken ?? null,
  refreshBearerToken,
  onAuthenticationLost: () => tokenStore.clear(),
});

export const createHttpSessionPort = (
  client: SessionHttpClient = api,
  unauthenticatedClient: SessionHttpClient = anonymousApi,
): SessionPort => ({
  restore: async () => {
    if (!tokenStore.read()) return null;
    return client.get<CurrentActor>('/api/Users/me');
  },
  getCurrentActor: () => client.get<CurrentActor>('/api/Users/me'),
  signIn: async (input: SignInInput) => {
    const tokens = await unauthenticatedClient.post<BearerTokens>(
      '/api/Users/login',
      input,
    );
    tokenStore.write(tokens);

    try {
      return await client.get<CurrentActor>('/api/Users/me');
    } catch (error) {
      tokenStore.clear();
      throw error;
    }
  },
  refresh: async () => {
    const token = await refreshBearerToken();
    return token ? client.get<CurrentActor>('/api/Users/me') : null;
  },
  signOut: async () => {
    try {
      await client.post<void>('/api/Users/logout', {});
    } finally {
      tokenStore.clear();
    }
  },
});
