import { isCancel } from 'axios';

import { toApiError, type ApiError } from '@/lib/api-error';

import {
  useNotifications,
  type NotificationInput,
} from './notifications-store';

export type ErrorNotification = {
  type: 'error';
  title: string;
  message: string;
};

export const validationErrorNotification: ErrorNotification = {
  type: 'error',
  title: 'Thông tin chưa hợp lệ',
  message: 'Kiểm tra các trường được đánh dấu rồi thử lại.',
};

export const describeApiError = (error: ApiError): ErrorNotification => {
  const copy: Record<ApiError['kind'], Omit<ErrorNotification, 'type'>> = {
    validation: {
      title: 'Thông tin chưa hợp lệ',
      message: 'Kiểm tra các trường được đánh dấu rồi thử lại.',
    },
    'authentication-required': {
      title: 'Phiên đăng nhập cần được xác thực',
      message: 'Đăng nhập lại để tiếp tục thao tác.',
    },
    forbidden: {
      title: 'Không có quyền thực hiện',
      message: 'Tài khoản hiện tại không có quyền cho thao tác này.',
    },
    'not-found': {
      title: 'Không tìm thấy dữ liệu',
      message: 'Dữ liệu không tồn tại hoặc không còn trong phạm vi truy cập.',
    },
    'duplicate-or-lifecycle-conflict': {
      title: 'Không thể hoàn tất thay đổi',
      message: 'Kiểm tra dữ liệu và trạng thái hiện tại trước khi tiếp tục.',
    },
    'duplicate-conflict': {
      title: 'Thông tin đã tồn tại',
      message: 'Hãy kiểm tra và cập nhật thông tin trước khi thử lại.',
    },
    'lifecycle-conflict': {
      title: 'Trạng thái không cho phép thao tác',
      message: 'Kiểm tra trạng thái hiện tại trước khi tiếp tục.',
    },
    'concurrency-conflict': {
      title: 'Dữ liệu đã thay đổi',
      message: 'Tải lại dữ liệu để xem phiên bản mới nhất trước khi tiếp tục.',
    },
    'rate-limited': {
      title: 'Bạn thao tác quá nhanh',
      message:
        error.retryAfterSeconds !== undefined
          ? `Hãy chờ ${error.retryAfterSeconds} giây trước khi thử lại.`
          : 'Hãy chờ một lúc trước khi thử lại.',
    },
    unexpected: {
      title: 'Không thể hoàn tất yêu cầu',
      message: 'Hệ thống chưa thể xử lý yêu cầu. Hãy thử lại sau.',
    },
  };
  const { title, message } = copy[error.kind] ?? copy.unexpected;

  return {
    type: 'error',
    title,
    message: error.correlationId
      ? `${message} Mã tham chiếu: ${error.correlationId}`
      : message,
  };
};

export type FeedbackContext = Pick<NotificationInput, 'actorId' | 'resource'>;

export const notify = (notification: NotificationInput) =>
  useNotifications.getState().addNotification(notification);

export const normalizeFeedbackError = (error: unknown): ApiError => {
  if (error && typeof error === 'object' && 'kind' in error)
    return error as ApiError;
  return toApiError(null, null);
};

/** Report at the request/submit boundary, never as a rendering side effect. */
export const notifyApiError = (
  error: unknown,
  context: FeedbackContext = {},
) => {
  if (isCancel(error)) return;
  const normalized = normalizeFeedbackError(error);
  const description = describeApiError(normalized);
  // Field-level validation copy is allowed; raw ProblemDetails title/detail is not.
  const fields =
    normalized.kind === 'validation'
      ? [...new Set(Object.values(normalized.fieldErrors ?? {}).flat())]
          .slice(0, 3)
          .join(' ')
      : '';
  notify({
    ...description,
    message: fields || description.message,
    dedupeKey: JSON.stringify([normalized.code ?? normalized.kind, fields]),
    ...context,
  });
};

export const notifyInvalidSubmit = (
  messages: string[] = [],
  context: FeedbackContext = {},
) =>
  notify({
    ...validationErrorNotification,
    message:
      [...new Set(messages)].slice(0, 3).join(' ') ||
      validationErrorNotification.message,
    ...context,
  });
