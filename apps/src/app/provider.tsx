import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { i18n as I18nInstance } from 'i18next';
import * as React from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { I18nextProvider, useTranslation } from 'react-i18next';

import { MainErrorFallback } from '@/components/errors/main';
import { Notifications } from '@/components/ui/notifications';
import { Spinner } from '@/components/ui/spinner';
import { appI18n, translatorFor } from '@/lib/i18n/instance';
import { createAppQueryClient } from '@/lib/react-query';
import { SessionCacheBoundary } from '@/lib/session/session-cache-boundary';
import { SessionProvider } from '@/lib/session/session-provider';

type AppProvidersProps = {
  children: React.ReactNode;
  i18n?: I18nInstance;
};

export const AppProviders = ({ children, i18n }: AppProvidersProps) => {
  const { i18n: inheritedI18n } = useTranslation();

  const selectedI18n = i18n ?? inheritedI18n ?? appI18n;

  const [queryClient] = React.useState(() =>
    createAppQueryClient(translatorFor(selectedI18n)),
  );

  return (
    <I18nextProvider i18n={selectedI18n}>
      <Notifications />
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
              {children}
            </SessionProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </React.Suspense>
    </I18nextProvider>
  );
};
