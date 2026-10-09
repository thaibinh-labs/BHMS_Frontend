import type { ApiError } from '@/lib/api-error';
import { screen, userEvent, view } from '@/testing/test-utils';

import { ApiErrorState, ErrorState, LoadingState } from './state-surface';

test('renders a labelled loading region and invokes retry for recoverable errors', async () => {
  const onRetry = vi.fn();
  const { rerender } = view(<LoadingState label="Đang tải danh sách phòng" />);

  expect(screen.getByRole('status')).toHaveAccessibleName(
    'Đang tải danh sách phòng',
  );

  rerender(<ErrorState onRetry={onRetry} />);
  await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

  expect(onRetry).toHaveBeenCalledOnce();
});

test.each([
  ['validation', 'Cần kiểm tra lại thông tin'],
  ['duplicate-or-lifecycle-conflict', 'Không thể hoàn tất thay đổi'],
  ['concurrency-conflict', 'Dữ liệu đã thay đổi'],
  ['unexpected', 'Không thể hoàn tất yêu cầu'],
] as const)(
  'maps ApiError %s to a safe state surface',
  (kind, expectedTitle) => {
    const error: ApiError = {
      kind,
      status: 500,
      title: 'Untrusted server title',
      detail: 'Untrusted server detail',
      fieldErrors: {},
    };

    view(<ApiErrorState error={error} />);

    expect(screen.getByText(expectedTitle)).toBeInTheDocument();
    expect(screen.queryByText(error.title)).not.toBeInTheDocument();
    expect(screen.queryByText(error.detail!)).not.toBeInTheDocument();
  },
);

test('maps forbidden ApiError to the alert state', () => {
  const error: ApiError = {
    kind: 'forbidden',
    status: 403,
    title: 'Untrusted server title',
    fieldErrors: {},
  };

  view(<ApiErrorState error={error} />);

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Không có quyền truy cập',
  );
});

test('rate limits show safe timing without an immediate retry action', () => {
  const onRetry = vi.fn();
  view(
    <ApiErrorState
      error={{
        kind: 'rate-limited',
        status: 429,
        title: 'private server content',
        fieldErrors: {},
        retryAfterSeconds: 45,
      }}
      onRetry={onRetry}
    />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('45');
  expect(screen.queryByText('private server content')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'Thử lại' }),
  ).not.toBeInTheDocument();
});
