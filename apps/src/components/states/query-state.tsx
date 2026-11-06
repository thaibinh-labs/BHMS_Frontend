import { Button } from '@/components/ui/button';
import type { ApiError } from '@/lib/api-error';
import { useTranslate } from '@/lib/i18n/instance';

import { ApiErrorState, LoadingState } from './state-surface';

export const QueryState = ({
  pending,
  error,
  retry,
  notificationOnly = false,
}: {
  pending: boolean;
  error: unknown;
  retry: () => void;
  notificationOnly?: boolean;
}) => {
  const t = useTranslate();

  if (pending) return <LoadingState />;

  if (error) {
    if (notificationOnly)
      return (
        <Button type="button" variant="outline" onClick={retry}>
          {t('common:retryLoading')}
        </Button>
      );

    return <ApiErrorState error={error as ApiError} onRetry={retry} />;
  }

  return null;
};
