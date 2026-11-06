import { FallbackProps } from 'react-error-boundary';

import { useTranslate } from '@/lib/i18n/instance';

import { RecoveryLayout } from '../layouts/recovery-layout';
import { Button } from '../ui/button';

type ErrorFallbackContentProps = {
  onRetry: () => void;
};

const ErrorFallbackContent = ({ onRetry }: ErrorFallbackContentProps) => {
  const t = useTranslate();

  return (
    <RecoveryLayout title={t('common:anErrorOccurredWhileDisplayingBHMS')}>
      <div
        className="flex flex-col items-center gap-4 text-center"
        role="alert"
      >
        <p className="max-w-md text-sm text-muted-foreground">
          {t('common:yourDataIsNotShownInThisMessageTryAgain')}
        </p>
        <p className="text-xs text-muted-foreground">
          {t('common:referenceBHMSRENDERERROR')}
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

export const MainErrorFallback = ({ resetErrorBoundary }: FallbackProps) => (
  <ErrorFallbackContent onRetry={resetErrorBoundary} />
);

export const RouteErrorFallback = () => (
  <ErrorFallbackContent onRetry={() => window.location.reload()} />
);
