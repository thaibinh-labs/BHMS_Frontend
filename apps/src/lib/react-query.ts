import { DefaultOptions, UseMutationOptions } from '@tanstack/react-query';
import { isCancel } from 'axios';

import type { ApiError } from './api-error';

export const retryTransientRead = (failureCount: number, error: unknown) => {
  if (failureCount >= 1 || isCancel(error)) return false;
  if ((error as ApiError)?.code === 'invalid_response') return false;
  const status = (error as ApiError)?.status;
  return status === null || (typeof status === 'number' && status >= 500);
};

export const queryConfig = {
  queries: {
    refetchOnWindowFocus: false,
    retry: retryTransientRead,
    retryDelay: 0,
    staleTime: 1000 * 60,
  },
  mutations: { retry: false },
} satisfies DefaultOptions;

export type ApiFnReturnType<FnType extends (...args: any) => Promise<any>> =
  Awaited<ReturnType<FnType>>;

export type QueryConfig<T extends (...args: any[]) => any> = Omit<
  ReturnType<T>,
  'queryKey' | 'queryFn'
>;

export type MutationConfig<
  MutationFnType extends (...args: any) => Promise<any>,
> = UseMutationOptions<
  ApiFnReturnType<MutationFnType>,
  Error,
  Parameters<MutationFnType>[0]
>;
