import { isCancel } from 'axios';

import { toApiError, type ApiError } from '@/lib/api-error';
import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import {
  useNotifications,
  type NotificationInput,
} from './notifications-store';

export type ErrorNotification = {
  type: 'error';
  title: string;
  message: string;
};

export const validationErrorNotification = (
  t: Translate = translate,
): ErrorNotification => ({
  type: 'error',
  title: t('common:invalidInformation'),
  message: t('common:checkTheMarkedFieldsAndRetry'),
});

export const describeApiError = (
  error: ApiError,
  t: Translate = translate,
): ErrorNotification => {
  const copy: Record<ApiError['kind'], Omit<ErrorNotification, 'type'>> = {
    validation: {
      title: t('common:invalidInformation'),
      message: t('common:checkTheMarkedFieldsAndRetry'),
    },
    'authentication-required': {
      title: t('common:sessionAuthenticationRequired'),
      message: t('common:signInAgainToContinue'),
    },
    forbidden: {
      title: t('common:actionNotPermitted'),
      message: t('common:yourAccountDoesNotHavePermissionForThisAction'),
    },
    'not-found': {
      title: t('common:dataNotFound'),
      message: t('common:theDataDoesNotExistOrIsOutsideYourAccess'),
    },
    'duplicate-or-lifecycle-conflict': {
      title: t('common:couldNotCompleteChange'),
      message: t('common:checkTheDataAndCurrentStatusBeforeContinuing'),
    },
    'duplicate-conflict': {
      title: t('common:informationAlreadyExists'),
      message: t('common:reviewAndUpdateTheInformationBeforeRetrying'),
    },
    'lifecycle-conflict': {
      title: t('common:currentStatusPreventsThisAction'),
      message: t('common:checkTheCurrentStatusBeforeContinuing'),
    },
    'concurrency-conflict': {
      title: t('common:dataHasChanged'),
      message: t('common:reloadTheDataToSeeTheLatestVersionBeforeContinuing'),
    },
    'rate-limited': {
      title: t('common:tooManyRequests'),
      message:
        error.retryAfterSeconds !== undefined
          ? t('common:waitValueSecondsBeforeRetrying', {
              v0: error.retryAfterSeconds,
            })
          : t('common:waitAMomentBeforeRetrying'),
    },
    unexpected: {
      title: t('common:couldNotCompleteRequest'),
      message: t('common:theRequestCouldNotBeProcessedTryAgainLater'),
    },
  };
  const { title, message } = copy[error.kind] ?? copy.unexpected;

  return {
    type: 'error',
    title,
    message,
  };
};

export type FeedbackContext = Pick<NotificationInput, 'actorId' | 'resource'>;

export const notify = (notification: NotificationInput) =>
  useNotifications.getState().addNotification(notification);

export const normalizeFeedbackError = (
  error: unknown,
  t: Translate = translate,
): ApiError => {
  if (error && typeof error === 'object' && 'kind' in error)
    return error as ApiError;

  return toApiError(null, null, undefined, undefined, t);
};

/** Report at the request/submit boundary, never as a rendering side effect. */
export const notifyApiError = (
  error: unknown,
  context: FeedbackContext = {},
  t: Translate = translate,
) => {
  if (isCancel(error)) return;
  const normalized = normalizeFeedbackError(error, t);
  const description = describeApiError(normalized, t);
  // Field-level validation copy is allowed; raw ProblemDetails title/detail is not.
  const fields =
    normalized.kind === 'validation'
      ? [...new Set(Object.values(normalized.fieldErrors ?? {}).flat())]
          .slice(0, 3)
          .join(' ')
      : '';
  // Support can trace a reported failure by its correlation ID.
  const reference = normalized.correlationId
    ? ` ${t('common:referenceValue', { v0: normalized.correlationId })}`
    : '';
  notify({
    ...description,
    message: `${fields || description.message}${reference}`,
    dedupeKey: JSON.stringify([normalized.code ?? normalized.kind, fields]),
    ...context,
  });
};

export const notifyInvalidSubmit = (
  messages: string[] = [],
  context: FeedbackContext = {},
  t: Translate = translate,
) =>
  notify({
    ...validationErrorNotification(t),
    message:
      [...new Set(messages)].slice(0, 3).join(' ') ||
      validationErrorNotification(t).message,
    ...context,
  });
