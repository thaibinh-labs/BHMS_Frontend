import * as React from 'react';

import { RecoveryLayout } from '@/components/layouts/recovery-layout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useTranslate } from '@/lib/i18n/instance';

export type StartupInitializer = () => Promise<void | undefined>;
type AppStartupProps = {
  children: React.ReactNode;
  initialize: StartupInitializer;
};

export const StartupLoading = () => {
  const t = useTranslate();

  return (
    <RecoveryLayout title={t('app:startingBHMS')}>
      <div
        className="flex flex-col items-center gap-4"
        role="status"
        aria-busy="true"
        aria-label={t('app:startingBHMS')}
      >
        <Spinner size="xl" />
        <span className="sr-only">{t('app:startingBHMS')}</span>
      </div>
    </RecoveryLayout>
  );
};

type StartupFailureProps = {
  onRetry: () => void;
};

export const StartupFailure = ({ onRetry }: StartupFailureProps) => {
  const t = useTranslate();

  return (
    <RecoveryLayout title={t('app:couldNotStartBHMS')}>
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="alert"
      >
        <p className="max-w-md text-sm text-muted-foreground">
          {t('app:theApplicationStartupServiceIsUnavailableTryAgainOrReload')}
        </p>
        <p className="text-xs text-muted-foreground">
          {t('app:referenceBHMSSTARTUPERROR')}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={onRetry}>{t('common:tryAgain')}</Button>
          <Button
            onClick={() => window.location.reload()}
            type="button"
            variant="outline"
          >
            {t('common:reloadPage')}
          </Button>
        </div>
      </div>
    </RecoveryLayout>
  );
};

export const AppStartup = ({ children, initialize }: AppStartupProps) => {
  const [attempt, setAttempt] = React.useState(0);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );

  React.useEffect(() => {
    let active = true;
    setStatus('loading');
    initialize()
      .then(() => {
        if (active) setStatus('ready');
      })
      .catch(() => {
        if (active) setStatus('failed');
      });

    return () => {
      active = false;
    };
  }, [attempt, initialize]);

  if (status === 'loading') return <StartupLoading />;
  if (status === 'failed')
    return <StartupFailure onRetry={() => setAttempt((value) => value + 1)} />;

  return <>{children}</>;
};
