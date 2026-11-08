import { translate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

export type ApiErrorKind =
  | 'validation'
  | 'authentication-required'
  | 'forbidden'
  | 'not-found'
  | 'duplicate-or-lifecycle-conflict'
  | 'duplicate-conflict'
  | 'lifecycle-conflict'
  | 'concurrency-conflict'
  | 'rate-limited'
  | 'unexpected';
export type ApiError = {
  kind: ApiErrorKind;
  status: number | null;
  title: string;
  detail?: string;
  fieldErrors: Record<string, string[]>;
  correlationId?: string;
  code?: string;
  currentVersion?: string;
  retryAfterSeconds?: number;
};
type ProblemDetails = {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
  type?: string;
  traceId?: string;
  code?: string;
  currentVersion?: string;
};

const kindForStatus = (
  status: number,
  problem: ProblemDetails,
): ApiErrorKind => {
  if (status === 429) return 'rate-limited';

  switch (problem.code) {
    case 'validation_failed':
      return 'validation';
    case 'authentication_required':
      return 'authentication-required';
    case 'forbidden':
      return 'forbidden';
    case 'resource_not_found':
      return 'not-found';
    case 'duplicate_resource':
      return 'duplicate-conflict';
    case 'lifecycle_conflict':
      return 'lifecycle-conflict';
    case 'concurrency_conflict':
      return 'concurrency-conflict';
  }

  if (status === 400 || status === 422) return 'validation';
  if (status === 401) return 'authentication-required';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'duplicate-or-lifecycle-conflict';

  return 'unexpected';
};

export const toApiError = (
  status: number | null,
  body: unknown,
  correlationId?: string,
  retryAfter?: string,
  t: Translate = translate,
): ApiError => {
  const problem = (
    body && typeof body === 'object' ? body : {}
  ) as ProblemDetails;

  return {
    kind: status === null ? 'unexpected' : kindForStatus(status, problem),
    status,
    title: problem.title ?? t('common:couldNotCompleteRequest'),
    detail: problem.detail,
    fieldErrors: problem.errors ?? {},
    correlationId: correlationId ?? problem.traceId,
    code: problem.code,
    currentVersion: problem.currentVersion,
    retryAfterSeconds: parseRetryAfter(retryAfter),
  };
};

const parseRetryAfter = (value?: string): number | undefined => {
  if (!value?.trim()) return undefined;

  if (/^\d+$/.test(value.trim())) {
    const seconds = Number(value);

    return Number.isSafeInteger(seconds) ? seconds : undefined;
  }

  // Only HTTP dates, never permissive Date.parse numeric/date shorthand.
  if (
    !/^[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(
      value,
    )
  )
    return undefined;
  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp)
    ? Math.max(0, Math.ceil((timestamp - Date.now()) / 1000))
    : undefined;
};

const apiErrorKinds: readonly ApiErrorKind[] = [
  'validation',
  'authentication-required',
  'forbidden',
  'not-found',
  'duplicate-or-lifecycle-conflict',
  'duplicate-conflict',
  'lifecycle-conflict',
  'concurrency-conflict',
  'rate-limited',
  'unexpected',
];

/** Builds an ApiError for failures the client detects itself, such as an invalid response. */
export const createApiError = (
  kind: ApiErrorKind,
  fields: Partial<Omit<ApiError, 'kind'>> = {},
  t: Translate = translate,
): ApiError => ({
  status: null,
  title: t('common:couldNotCompleteRequest'),
  fieldErrors: {},
  ...fields,
  kind,
});

/** Use this guard instead of `as ApiError` when handling unknown errors. */
export const isApiError = (value: unknown): value is ApiError => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ApiError>;

  return (
    apiErrorKinds.includes(candidate.kind as ApiErrorKind) &&
    (candidate.status === null || typeof candidate.status === 'number') &&
    typeof candidate.title === 'string' &&
    typeof candidate.fieldErrors === 'object' &&
    candidate.fieldErrors !== null
  );
};
