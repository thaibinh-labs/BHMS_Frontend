import Axios, {
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { parse } from 'lossless-json';
import { nanoid } from 'nanoid';

import { env } from '@/config/env';
import { toApiError } from '@/lib/api-error';
import { sessionRequestsWithoutRefresh } from '@/lib/api-routes';
import { translate, getLanguage } from '@/lib/i18n/instance';
import type { Language } from '@/lib/i18n/language';
import type { Translate } from '@/lib/i18n/resources';

export type SessionAccessPort = {
  getBearerToken?: () => Promise<string | null>;
  refreshBearerToken?: () => Promise<string | null>;
  onAuthenticationLost?: () => void;
};
export type QueryParameters = Record<
  string,
  string | number | boolean | undefined
>;
export type RequestOptions = Pick<AxiosRequestConfig, 'signal' | 'headers'> & {
  params?: QueryParameters;
  lossless?: boolean;
};

const requestOptions = (options?: RequestOptions): AxiosRequestConfig => {
  const { lossless, ...config } = options ?? {};

  return lossless
    ? {
        ...config,
        transformResponse: [
          (data: unknown) => {
            if (typeof data !== 'string' || !data) return data;

            try {
              return parse(data, undefined, { parseNumber: (value) => value });
            } catch {
              return data;
            }
          },
        ],
      }
    : config;
};

// A stalled request, including a refresh every other request waits on, must end.
const requestTimeoutMs = 30_000;

export const createHttpClient = (
  session: SessionAccessPort = {},
  language: () => Language = getLanguage,
  t: Translate = translate,
) => {
  const client = Axios.create({
    baseURL: env.API_URL,
    timeout: requestTimeoutMs,
  });
  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      config.headers.Accept = 'application/json';
      config.headers['Accept-Language'] = language();
      config.headers['X-Correlation-ID'] ??= nanoid();
      const token = await session.getBearerToken?.();
      if (token) config.headers.Authorization = `Bearer ${token}`;

      return config;
    },
  );
  client.interceptors.response.use(
    (response) => response.data,
    async (error) => {
      if (Axios.isCancel(error)) return Promise.reject(error);
      const config = error.config as
        | (InternalAxiosRequestConfig & {
            _authenticationRetried?: boolean;
          })
        | undefined;
      const requestPath = config?.url ?? '';
      const canRefresh =
        error.response?.status === 401 &&
        config &&
        !config._authenticationRetried &&
        !sessionRequestsWithoutRefresh.some((path) => path === requestPath);

      if (canRefresh && session.refreshBearerToken) {
        config._authenticationRetried = true;
        const token = await session.refreshBearerToken();

        if (token) {
          config.headers.Authorization = `Bearer ${token}`;

          return client.request(config);
        }
      }

      if (error.response?.status === 401 && config?._authenticationRetried) {
        session.onAuthenticationLost?.();
      }

      return Promise.reject(
        toApiError(
          error.response?.status ?? null,
          error.response?.data,
          error.response?.headers?.['x-correlation-id'],
          error.response?.headers?.['retry-after'],
          t,
        ),
      );
    },
  );

  // The response interceptor unwraps data, which Axios's result type cannot express.
  return {
    get: <T>(url: string, options?: RequestOptions) =>
      client.get<T, unknown>(url, requestOptions(options)) as Promise<T>,
    post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      client.post<T, unknown>(url, body, requestOptions(options)) as Promise<T>,
    put: <T>(url: string, body: unknown, options?: RequestOptions) =>
      client.put<T, unknown>(url, body, requestOptions(options)) as Promise<T>,
  };
};

/** Feature API modules consume this boundary, never Axios directly. */
const configuredSessionAccess: SessionAccessPort = {};

export const configureSessionAccess = (access: SessionAccessPort) => {
  configuredSessionAccess.getBearerToken = access.getBearerToken;
  configuredSessionAccess.refreshBearerToken = access.refreshBearerToken;
  configuredSessionAccess.onAuthenticationLost = access.onAuthenticationLost;
};

export const api = createHttpClient(
  configuredSessionAccess,
  undefined,
  translate,
);
