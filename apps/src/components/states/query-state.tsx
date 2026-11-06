import { Button } from '@/components/ui/button';
import type { ApiError } from '@/lib/api-error';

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
  if (pending) return <LoadingState />;

  if (error) {
    if (notificationOnly)
      return (
        <Button type="button" variant="outline" onClick={retry}>
          Thử tải lại
        </Button>
      );

    return <ApiErrorState error={error as ApiError} onRetry={retry} />;
  }

  return null;
};
