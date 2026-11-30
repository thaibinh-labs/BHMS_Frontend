import { act, fireEvent, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { manager, mount } from '@/app/__tests__/users-harness';
import { useNotifications } from '@/components/ui/notifications';
import { queryDescriptor } from '@/lib/query-keys';
import { mockAccess, mockAccounts } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

test('background detail refetch preserves draft/revision; stale submit is not replayed', async () => {
  const { user, client } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.clear(name);
  await user.type(name, 'Retained draft');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason');
  mockAccounts[manager].displayName = 'Server changed';
  mockAccess[manager].accessVersion = crypto.randomUUID();
  await act(() =>
    client.invalidateQueries({
      predicate: (query) => queryDescriptor(query)?.resource === 'account',
    }),
  );
  expect(name).toHaveValue('Retained draft');
  const write = vi.fn();
  server.events.on('request:start', ({ request }) => {
    if (request.method === 'PUT') write();
  });
  await user.click(screen.getByRole('button', { name: 'Lưu thông tin' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Lưu thông tin' }),
    ).toBeDisabled(),
  );
  expect(
    screen.queryByRole('region', { name: 'Khôi phục tài khoản' }),
  ).not.toBeInTheDocument();
  expect(name).toHaveValue('Retained draft');
  expect(screen.getByRole('button', { name: 'Lưu thông tin' })).toBeDisabled();
  expect(write).not.toHaveBeenCalled();
});

test('unchanged, reason-only, and change-and-revert profile submits send zero writes', async () => {
  const writes = vi.fn();
  server.use(
    http.put(`*/api/v1/users/${manager}`, () => {
      writes();

      return new HttpResponse(null, { status: 500 });
    }),
  );
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason only');
  await user.type(name, 'x');
  await user.keyboard('{Backspace}');
  expect(screen.getByRole('button', { name: 'Lưu thông tin' })).toBeDisabled();
  fireEvent.submit(screen.getByRole('form', { name: 'Chỉnh sửa hồ sơ' }));
  expect(writes).not.toHaveBeenCalled();
});

test('reactivation without readable access remains inactive and reports failure without recovery actions', async () => {
  mockAccounts[manager].isActive = false;
  mockAccess[manager].assignments = [];
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Kích hoạt lại' }),
  );
  const dialog = screen.getByRole('dialog');
  await user.type(within(dialog).getByLabelText('Lý do'), 'Restore');
  await user.click(within(dialog).getByRole('checkbox'));
  await user.click(
    within(dialog).getByRole('button', { name: 'Xác nhận kích hoạt lại' }),
  );
  await waitFor(() =>
    expect(useNotifications.getState().notifications).toHaveLength(1),
  );
  expect(
    screen.queryByRole('link', {
      name: 'Sửa quyền truy cập rồi quay lại tải mới',
    }),
  ).not.toBeInTheDocument();
  expect(mockAccounts[manager].isActive).toBe(false);
});

test('committed profile with failed follow-up read stays committed and blocks further writes', async () => {
  const { user } = await mount(`/app/users/${manager}?scope=all`);
  await user.click(
    await screen.findByRole('button', { name: 'Chỉnh sửa hồ sơ' }),
  );
  const name = await screen.findByLabelText('Tên hiển thị');
  await user.clear(name);
  await user.type(name, 'Committed name');
  await user.type(screen.getByLabelText('Lý do chỉnh sửa'), 'Reason');
  server.use(
    http.get(
      `*/api/v1/users/${manager}`,
      () => new HttpResponse(null, { status: 500 }),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Lưu thông tin' }));
  await screen.findByText(
    'Không thể xác thực lại dữ liệu và quyền truy cập. Hãy tải lại trước khi tiếp tục.',
  );
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'warning' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
  expect(
    screen.getByRole('heading', { name: 'Committed name', level: 1 }),
  ).toBeVisible();
  expect(mockAccounts[manager].displayName).toBe('Committed name');
});
