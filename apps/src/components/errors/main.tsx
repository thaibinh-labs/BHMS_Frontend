import { FallbackProps } from 'react-error-boundary';

import { isApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import { RecoveryLayout } from '../layouts/recovery-layout';
import { Button } from '../ui/button';

type ErrorFallbackContentProps = {
  onRetry: () => void;
  error?: unknown;
};

const ErrorFallbackContent = ({
  onRetry,
  error,
}: ErrorFallbackContentProps) => {
  const t = useTranslate();
  const correlationId = isApiError(error) ? error.correlationId : undefined;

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
          {correlationId
            ? t('common:referenceValue', { v0: correlationId })
            : t('common:referenceBHMSRENDERERROR')}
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

export const MainErrorFallback = ({
  error,
  resetErrorBoundary,
}: FallbackProps) => (
  <ErrorFallbackContent error={error} onRetry={resetErrorBoundary} />
);

export const RouteErrorFallback = () => (
  <ErrorFallbackContent onRetry={() => window.location.reload()} />
);
