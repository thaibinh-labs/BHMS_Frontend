import { describeApiError, notifyApiError } from '../error-notification';
import { useNotifications } from '../notifications-store';

test.each([
  'unexpected',
  'duplicate-conflict',
  'concurrency-conflict',
] as const)('%s notifications omit diagnostic IDs', (kind) => {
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
  const [notification] = useNotifications.getState().notifications;
  expect(notification.message).not.toContain(error.correlationId);
  expect(notification.message).not.toContain('Mã tham chiếu');
  expect(error.correlationId).toBe('technical-reference-123');
});
