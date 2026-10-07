import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import * as React from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { MainErrorFallback } from '@/components/errors/main';
import { Notifications } from '@/components/ui/notifications';
import { Spinner } from '@/components/ui/spinner';
import { queryConfig } from '@/lib/react-query';
import { SessionCacheBoundary } from '@/lib/session/session-cache-boundary';
import { SessionProvider } from '@/lib/session/session-provider';

type AppProvidersProps = {
  children: React.ReactNode;
};

export const AppProviders = ({ children }: AppProvidersProps) => {
  const [queryClient] = React.useState(
    () => new QueryClient({ defaultOptions: queryConfig }),
  );

  return (
    <>
      <React.Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-brand-gradient p-4 text-brand-foreground sm:p-6">
            <Spinner size="xl" />
          </div>
        }
      >
        <ErrorBoundary FallbackComponent={MainErrorFallback}>
          <QueryClientProvider client={queryClient}>
            <SessionProvider>
              <SessionCacheBoundary />
              {import.meta.env.DEV && <ReactQueryDevtools />}
              <Notifications />
              {children}
            </SessionProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </React.Suspense>
    </>
  );
};
