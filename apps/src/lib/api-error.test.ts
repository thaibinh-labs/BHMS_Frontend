// @vitest-environment node
import { createApiError, isApiError, toApiError } from './api-error';

test.each([
  [400, { errors: { code: ['Required'] } }, 'validation'],
  [401, {}, 'authentication-required'],
  [403, {}, 'forbidden'],
  [404, {}, 'not-found'],
  [409, { title: 'Duplicate code' }, 'duplicate-or-lifecycle-conflict'],
  [409, { code: 'concurrency_conflict' }, 'concurrency-conflict'],
  [429, {}, 'rate-limited'],
  [500, {}, 'unexpected'],
] as const)('maps ProblemDetails status %s to %s', (status, body, kind) => {
  expect(toApiError(status, body, 'corr-1')).toMatchObject({
    kind,
    status,
    correlationId: 'corr-1',
  });
});

test('parses Retry-After seconds and HTTP dates without trusting invalid values', () => {
  vi.spyOn(Date, 'now').mockReturnValue(
    Date.parse('Fri, 09 Oct 2026 00:00:00 GMT'),
  );
  expect(toApiError(429, {}, undefined, '60').retryAfterSeconds).toBe(60);
  expect(
    toApiError(429, {}, undefined, 'Fri, 09 Oct 2026 00:00:30 GMT')
      .retryAfterSeconds,
  ).toBe(30);

  for (const value of ['-1', 'invalid', '1.5', '999999999999999999999']) {
    expect(
      toApiError(429, {}, undefined, value).retryAfterSeconds,
    ).toBeUndefined();
  }

  vi.restoreAllMocks();
});

test('createApiError fills defaults and isApiError recognizes the result', () => {
  const error = createApiError('unexpected', { code: 'invalid_response' });

  expect(error).toMatchObject({
    kind: 'unexpected',
    status: null,
    code: 'invalid_response',
    fieldErrors: {},
  });
  expect(isApiError(error)).toBe(true);
  expect(isApiError(toApiError(409, { code: 'duplicate_resource' }))).toBe(
    true,
  );
});

test.each([null, undefined, 'error', new Error('x'), { kind: 'other' }])(
  'isApiError rejects %s',
  (value) => {
    expect(isApiError(value)).toBe(false);
  },
);
