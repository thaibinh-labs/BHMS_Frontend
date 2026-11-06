import * as React from 'react';

import {
  normalizeFeedbackError,
  notify,
  notifyApiError,
  type FeedbackContext,
} from '@/components/ui/notifications';
import { useTranslate } from '@/lib/i18n/instance';

import type { ApiError } from './api-error';

/** A committed write stays successful even if its follow-up reads fail. */
export const useOperationFeedback = ({
  actorId,
  resource,
  refresh,
}: FeedbackContext & {
  refresh: () => Promise<unknown>;
}) => {
  const t = useTranslate();

  const [error, setError] = React.useState<ApiError | null>(null);
  const [refreshFailed, setRefreshFailed] = React.useState(false);
  const [isRecovering, setIsRecovering] = React.useState(false);
  const recovering = React.useRef(false);

  const context = { actorId, resource };

  const fail = (cause: unknown) => {
    setError(normalizeFeedbackError(cause, t));
    notifyApiError(cause, context, t);
  };

  const afterSave = async () => {
    setError(null);

    try {
      await refresh();
      setRefreshFailed(false);
      notify({ type: 'success', title: t('common:changesSaved'), ...context });

      return true;
    } catch {
      setRefreshFailed(true);
      notify({
        type: 'warning',
        title: t('common:changesSaved'),
        message: t(
          'common:couldNotRevalidateDataAndAccessReloadBeforeContinuing',
        ),
        ...context,
      });

      return false;
    }
  };

  const recover = async () => {
    if (recovering.current) return;
    recovering.current = true;
    setIsRecovering(true);

    try {
      await refresh();
      setError(null);
      setRefreshFailed(false);
    } catch (cause) {
      setRefreshFailed(true);
      notifyApiError(cause, context, t);
    } finally {
      recovering.current = false;
      setIsRecovering(false);
    }
  };

  return {
    error,
    setError,
    fail,
    afterSave,
    refreshFailed,
    recover,
    isRecovering,
  };
};
