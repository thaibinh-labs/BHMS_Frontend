import type { RequestOptions } from '@/lib/api-client';

import type {
  CurrentActor,
  SessionPort,
  SignInInput,
} from './session-contract';

export type SessionHttpClient = {
  get<T>(url: string, options?: RequestOptions): Promise<T>;
  post<T>(url: string, body?: unknown, options?: RequestOptions): Promise<T>;
};

export const createHttpSessionPort = (
  client: SessionHttpClient,
): SessionPort => ({
  restore: () => client.get<CurrentActor | null>('/api/v1/session/current'),
  getCurrentActor: () =>
    client.get<CurrentActor | null>('/api/v1/session/current'),
  signIn: (input: SignInInput) =>
    client.post<CurrentActor>('/api/v1/session/sign-in', input),
  refresh: () => client.post<CurrentActor | null>('/api/v1/session/refresh'),
  signOut: () => client.post<void>('/api/v1/session/sign-out'),
});
