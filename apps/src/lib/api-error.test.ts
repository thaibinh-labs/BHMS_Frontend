import { toApiError } from './api-error';

test.each([
  [400, { errors: { code: ['Required'] } }, 'validation'],
  [401, {}, 'authentication-required'],
  [403, {}, 'forbidden'],
  [404, {}, 'not-found'],
  [409, { title: 'Duplicate code' }, 'duplicate-or-lifecycle-conflict'],
  [409, { type: 'https://example.test/concurrency' }, 'concurrency-conflict'],
  [500, {}, 'unexpected'],
] as const)('maps ProblemDetails status %s to %s', (status, body, kind) => {
  expect(toApiError(status, body, 'corr-1')).toMatchObject({
    kind,
    status,
    correlationId: 'corr-1',
  });
});
