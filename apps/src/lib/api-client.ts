import Axios, {
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { nanoid } from 'nanoid';

import { env } from '@/config/env';
import { toApiError } from '@/lib/api-error';

export type SessionAccessPort = {
  getBearerToken?: () => Promise<string | null>;
};

export type RequestOptions = Pick<AxiosRequestConfig, 'signal' | 'headers'>;

export const createBhmsHttpClient = (session: SessionAccessPort = {}) => {
  const client = Axios.create({ baseURL: env.API_URL });

  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      config.headers.Accept = 'application/json';
      config.headers['X-Correlation-ID'] ??= nanoid();
      const token = await session.getBearerToken?.();
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
  );

  client.interceptors.response.use(
    (response) => response.data,
    (error) =>
      Promise.reject(
        toApiError(
          error.response?.status ?? null,
          error.response?.data,
          error.response?.headers?.['x-correlation-id'],
        ),
      ),
  );

  return {
    get: <T>(url: string, options?: RequestOptions) =>
      client.get<T, T>(url, options),
    post: <T>(url: string, body?: unknown, options?: RequestOptions) =>
      client.post<T, T>(url, body, options),
  };
};

/** Feature API modules consume this boundary, never Axios directly. */
export const api = createBhmsHttpClient();
