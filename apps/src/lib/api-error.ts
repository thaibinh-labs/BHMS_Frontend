export type ApiErrorKind =
  | 'validation'
  | 'authentication-required'
  | 'forbidden'
  | 'not-found'
  | 'duplicate-or-lifecycle-conflict'
  | 'concurrency-conflict'
  | 'unexpected';

export type ApiError = {
  kind: ApiErrorKind;
  status: number | null;
  title: string;
  detail?: string;
  fieldErrors: Record<string, string[]>;
  correlationId?: string;
};

type ProblemDetails = {
  title?: string;
  detail?: string;
  status?: number;
  errors?: Record<string, string[]>;
  type?: string;
  traceId?: string;
};

const kindForStatus = (
  status: number,
  problem: ProblemDetails,
): ApiErrorKind => {
  if (status === 400 && problem.errors) return 'validation';
  if (status === 401) return 'authentication-required';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (
    status === 409 &&
    /concurrenc/i.test(problem.type ?? problem.title ?? '')
  ) {
    return 'concurrency-conflict';
  }
  if (status === 409) return 'duplicate-or-lifecycle-conflict';
  return 'unexpected';
};

export const toApiError = (
  status: number | null,
  body: unknown,
  correlationId?: string,
): ApiError => {
  const problem = (body ?? {}) as ProblemDetails;
  return {
    kind: status === null ? 'unexpected' : kindForStatus(status, problem),
    status,
    title: problem.title ?? 'Không thể hoàn tất yêu cầu',
    detail: problem.detail,
    fieldErrors: problem.errors ?? {},
    correlationId: correlationId ?? problem.traceId,
  };
};
