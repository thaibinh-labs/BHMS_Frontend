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
type AuthenticatedRequestConfig = InternalAxiosRequestConfig & {
  _authenticationRetried?: boolean;
  /** The bearer this attempt sent, so a 401 can tell a stale token from a lost session. */
  _bearerToken?: string | null;
};

export type RequestOptions = Pick<
  AxiosRequestConfig,
  'signal' | 'headers' | 'responseType'
> & {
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

/** A failed download arrives as binary data too, so the problem body is read from its text. */
const readProblem = async (data: unknown) => {
  if (!(data instanceof Blob)) return data;

  try {
    // FileReader, because not every Blob implementation has `.text()`.
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(data);
    });

    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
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
    async (config: AuthenticatedRequestConfig) => {
      // A file download takes any type; every other response is JSON.
      config.headers.Accept =
        config.responseType === 'blob' ? '*/*' : 'application/json';
      config.headers['Accept-Language'] = language();
      config.headers['X-Correlation-ID'] ??= nanoid();
      const token = await session.getBearerToken?.();
      config._bearerToken = token ?? null;
      if (token) config.headers.Authorization = `Bearer ${token}`;

      return config;
    },
  );
  client.interceptors.response.use(
    (response) => response.data,
    async (error) => {
      if (Axios.isCancel(error)) return Promise.reject(error);
      const config = error.config as AuthenticatedRequestConfig | undefined;
      const requestPath = (config?.url ?? '').split('?')[0];
      const canRefresh =
        error.response?.status === 401 &&
        config &&
        !config._authenticationRetried &&
        !sessionRequestsWithoutRefresh.some((path) => path === requestPath);

      if (canRefresh && session.refreshBearerToken) {
        config._authenticationRetried = true;
        const current = (await session.getBearerToken?.()) ?? null;

        // Another request already rotated the token: retry with it instead of refreshing again.
        if (current && current !== config._bearerToken)
          return client.request(config);

        const token = await session.refreshBearerToken();

        if (token) {
          config.headers.Authorization = `Bearer ${token}`;

          return client.request(config);
        }
      }

      if (error.response?.status === 401 && config?._authenticationRetried) {
        const current = (await session.getBearerToken?.()) ?? null;

        // A session started after this request belongs to someone else; keep it.
        if (current === null || current === config._bearerToken)
          session.onAuthenticationLost?.();
      }

      return Promise.reject(
        toApiError(
          error.response?.status ?? null,
          await readProblem(error.response?.data),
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
    delete: <T>(url: string, options?: RequestOptions) =>
      client.delete<T, unknown>(url, requestOptions(options)) as Promise<T>,
    /** A file's data (the browser's `Blob` type), fetched with the bearer token a plain link would lack. */
    download: (url: string, options?: RequestOptions) =>
      client.get<Blob, unknown>(url, {
        ...requestOptions(options),
        responseType: 'blob',
      }) as Promise<Blob>,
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
