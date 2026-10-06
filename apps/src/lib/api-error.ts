export type ApiErrorKind =
  | 'validation'
  | 'authentication-required'
  | 'forbidden'
  | 'not-found'
  | 'duplicate-or-lifecycle-conflict'
  | 'duplicate-conflict'
  | 'lifecycle-conflict'
  | 'concurrency-conflict'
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
): ApiError => {
  const problem = (
    body && typeof body === 'object' ? body : {}
  ) as ProblemDetails;
  return {
    kind: status === null ? 'unexpected' : kindForStatus(status, problem),
    status,
    title: problem.title ?? 'Không thể hoàn tất yêu cầu',
    detail: problem.detail,
    fieldErrors: problem.errors ?? {},
    correlationId: correlationId ?? problem.traceId,
    code: problem.code,
    currentVersion: problem.currentVersion,
  };
};
