import { env } from '@/config/env';

let mockingStartup: Promise<void> | undefined;

export const enableMocking = (): Promise<void> => {
  if (!import.meta.env.DEV || !env.ENABLE_API_MOCKING) return Promise.resolve();

  mockingStartup ??= import('./browser')
    .then(({ worker }) => worker.start({ quiet: true }))
    .then(() => undefined);

  return mockingStartup;
};
