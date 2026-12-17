// @vitest-environment node
import { describeApiError, notifyApiError } from '../error-notification';
import { useNotifications } from '../notifications-store';

test.each([
  'unexpected',
  'duplicate-conflict',
  'concurrency-conflict',
] as const)(
  '%s notifications append the correlation ID as a reference',
  (kind) => {
    useNotifications.getState().clearNotifications();
    const error = {
      kind,
      status: 409,
      title: 'Internal title',
      fieldErrors: {},
      correlationId: 'technical-reference-123',
    };
    expect(describeApiError(error)).toEqual(
      describeApiError({ ...error, correlationId: undefined }),
    );
    notifyApiError(error);
    notifyApiError({ ...error, correlationId: 'technical-reference-456' });
    const { notifications } = useNotifications.getState();
    // The reference doesn't defeat deduplication by error code.
    expect(notifications).toHaveLength(1);
    expect(notifications[0].message).toContain(
      'Mã tham chiếu: technical-reference-123',
    );
  },
);
