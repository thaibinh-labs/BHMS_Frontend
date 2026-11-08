import {
  api,
  configureSessionAccess,
  createHttpClient,
  type RequestOptions,
} from '@/lib/api-client';
import type { ApiError } from '@/lib/api-error';
import { apiRoutes } from '@/lib/api-routes';
import { translate } from '@/lib/i18n/instance';

import {
  parseCurrentActor,
  type SessionPort,
  type SignInInput,
} from './session-contract';
import { normalizeBearerTokens, tokenStore } from './token-store';

export type SessionHttpClient = {
  get<T>(url: string, options?: RequestOptions): Promise<T>;
  post<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T>;
};

const anonymousApi = createHttpClient(undefined, undefined, translate);

// An outage or rate limit says nothing about the refresh token, so keep the session.
const isTransientFailure = (error: unknown) => {
  const { status } = error as Partial<ApiError>;

  return status === null || status === 429 || (status ?? 0) >= 500;
};

export const createTokenRefresher = (client: SessionHttpClient) => {
  let refreshInFlight: Promise<string | null> | null = null;
  // After a 429, wait out Retry-After instead of sending more refreshes.
  let rateLimited: { error: ApiError; until: number } | null = null;

  return () => {
    if (refreshInFlight) return refreshInFlight;
    if (rateLimited && Date.now() < rateLimited.until)
      return Promise.reject(rateLimited.error);
    const tokens = tokenStore.read();
    if (!tokens) return Promise.resolve(null);
    // Local password-change cleanup must win over an already pending refresh.
    let sessionChanged = false;
    const unsubscribe = tokenStore.subscribe(() => {
      sessionChanged = true;
    });
    refreshInFlight = client
      .post<unknown>(apiRoutes.session.refresh, {
        refreshToken: tokens.refreshToken,
      })
      .then((response) => {
        if (sessionChanged) return null;
        const refreshedTokens = normalizeBearerTokens(response);
        tokenStore.write(refreshedTokens);

        return refreshedTokens.accessToken;
      })
      .catch((error: unknown) => {
        if (sessionChanged) return null;
        const { status, retryAfterSeconds } = error as Partial<ApiError>;
        if (status === 429 && retryAfterSeconds)
          rateLimited = {
            error: error as ApiError,
            until: Date.now() + retryAfterSeconds * 1000,
          };
        if (isTransientFailure(error)) throw error;
        tokenStore.clear();

        return null;
      })
      .finally(() => {
        unsubscribe();
        refreshInFlight = null;
      });

    return refreshInFlight;
  };
};

const refreshBearerToken = createTokenRefresher(anonymousApi);

configureSessionAccess({
  getBearerToken: async () => tokenStore.read()?.accessToken ?? null,
  refreshBearerToken,
  onAuthenticationLost: () => tokenStore.clear(),
});

export const createHttpSessionPort = (
  client: SessionHttpClient = api,
  unauthenticatedClient: SessionHttpClient = anonymousApi,
): SessionPort => {
  const loadCurrentActor = async () => {
    let response: unknown;

    try {
      response = await client.get<unknown>(apiRoutes.session.currentUser);
    } catch (error) {
      if (
        (
          error as {
            status?: number;
          }
        ).status === 401
      )
        tokenStore.clear();
      throw error;
    }

    try {
      return parseCurrentActor(response);
    } catch (error) {
      tokenStore.clear();
      throw error;
    }
  };

  return {
    restore: async () => {
      if (!tokenStore.read()) return null;

      return loadCurrentActor();
    },
    getCurrentActor: loadCurrentActor,
    signIn: async (input: SignInInput, isCurrent = () => true) => {
      try {
        const tokens = normalizeBearerTokens(
          await unauthenticatedClient.post<unknown>(
            apiRoutes.session.login,
            input,
          ),
        );
        // Load the actor with the new token directly, so a slower overlapping
        // sign-in never overwrites the stored session of a newer one.
        const actor = parseCurrentActor(
          await unauthenticatedClient.get<unknown>(
            apiRoutes.session.currentUser,
            { headers: { Authorization: `Bearer ${tokens.accessToken}` } },
          ),
        );
        if (!isCurrent()) throw new Error('Session changed.');
        tokenStore.write(tokens);

        return actor;
      } catch (error) {
        if (isCurrent()) tokenStore.clear();
        throw error;
      }
    },
    signOut: async () => {
      try {
        await client.post<void>(apiRoutes.session.logout, {});
      } finally {
        tokenStore.clear();
      }
    },
  };
};
