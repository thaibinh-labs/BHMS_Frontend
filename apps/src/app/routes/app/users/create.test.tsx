import { http, HttpResponse } from 'msw';

import {
  manager,
  mount,
  ownerCreateReview,
  staffCreateReview,
} from '@/app/__tests__/users-harness';
import { useNotifications } from '@/components/ui/notifications';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

test('successful account creation emits one shared success notification and keeps credentials out of feedback', async () => {
  const { user, router, client } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toMatch(/\/app\/users\/[\da-f-]+$/),
  );
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'success', title: 'Đã lưu thay đổi.' },
  ]);
  expect(useNotifications.getState().queue).toHaveLength(0);
  expect(
    JSON.stringify(useNotifications.getState().notifications),
  ).not.toContain('Synthetic-New-123!');
  expect(client.getMutationCache().getAll()).toHaveLength(0);
});

test('duplicate onboarding returns to login field, retains profile, and keeps credentials out of cache', async () => {
  server.use(
    http.post('*/api/v1/users', () =>
      HttpResponse.json({ code: 'duplicate_resource' }, { status: 409 }),
    ),
  );
  const { user, client } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Email đăng nhập')).toHaveAttribute(
      'aria-invalid',
      'true',
    ),
  );
  expect(screen.getByLabelText('Email đăng nhập')).toHaveValue(
    'synthetic@example.test',
  );
  expect(screen.getAllByText('Email đăng nhập đã tồn tại.')).toHaveLength(1);
  expect(useNotifications.getState().notifications).toMatchObject([
    { type: 'error' },
  ]);
  expect(client.getMutationCache().getAll()).toHaveLength(0);
  expect(
    JSON.stringify(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.state.data),
    ),
  ).not.toContain('Synthetic-New-123!');
});

test('unknown create outcome keeps persistent verification and blocks replay', async () => {
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const { user } = await ownerCreateReview();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await screen.findByText(/Kết quả tạo tài khoản chưa xác định/);
  expect(screen.getByRole('button', { name: 'Tạo tài khoản' })).toBeDisabled();
  expect(
    screen.getByRole('link', {
      name: 'Kiểm tra tài khoản bằng email (tab mới)',
    }),
  ).toHaveAttribute('target', '_blank');
  expect(
    screen.queryByRole('button', { name: 'Đã kiểm tra, chuẩn bị lần tạo mới' }),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(writes).toHaveBeenCalledTimes(1);
});

test('validation starts on Continue, revalidates corrections, and visibility never submits', async () => {
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const { user } = await mount('/app/users/new?scope=all');
  const email = await screen.findByLabelText('Email đăng nhập');
  await user.type(email, 'invalid');
  await user.tab();
  expect(screen.getByLabelText('Tên hiển thị')).toHaveFocus();
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));
  expect(email).toHaveFocus();
  expect(email).toHaveAttribute('aria-invalid', 'true');
  await user.clear(email);
  await user.type(email, 'valid@example.test');
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await user.clear(email);
  expect(email).toHaveAttribute('aria-invalid', 'true');
  await user.type(email, 'valid@example.test');
  expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Synthetic staff');
  const password = screen.getByLabelText('Mật khẩu ban đầu');
  expect(password).toBeRequired();
  expect(password).toHaveAttribute('name', 'credentials.initialPassword');
  expect(password).toHaveAttribute('autocomplete', 'new-password');
  await user.type(password, 'Synthetic-New-123!');
  await user.click(
    screen.getByRole('button', { name: 'Hiện mật khẩu ban đầu' }),
  );
  expect(password).toHaveAttribute('type', 'text');
  await user.click(screen.getByRole('button', { name: 'Ẩn mật khẩu ban đầu' }));
  expect(password).toHaveAttribute('type', 'password');
  const confirmation = screen.getByLabelText('Xác nhận mật khẩu');
  expect(confirmation).toBeRequired();
  expect(confirmation).toHaveAttribute('name', 'confirmation');
  await user.type(confirmation, 'Synthetic-New-123!');
  expect(confirmation).not.toHaveAttribute('aria-invalid', 'true');
  await user.type(password, 'changed');
  expect(confirmation).toHaveAttribute('aria-invalid', 'true');
  expect(password).toHaveFocus();
  await user.clear(confirmation);
  await user.type(confirmation, 'Synthetic-New-123!changed');
  expect(confirmation).not.toHaveAttribute('aria-invalid', 'true');
  expect(writes).not.toHaveBeenCalled();
});

test('reason validation waits for Submit and continues revalidating after correction', async () => {
  const { user } = await staffCreateReview();
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.error();
    }),
  );
  const reason = screen.getByLabelText('Lý do tạo tài khoản');
  await user.clear(reason);
  await user.tab();
  expect(reason).not.toHaveAttribute('aria-invalid', 'true');
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(reason).toHaveAttribute('aria-invalid', 'true');
  expect(reason).toHaveFocus();
  await user.type(reason, 'Synthetic reason');
  expect(reason).not.toHaveAttribute('aria-invalid', 'true');
  await user.clear(reason);
  expect(reason).toHaveAttribute('aria-invalid', 'true');
  expect(writes).not.toHaveBeenCalled();
});

test('indexed assignment rejection returns to the retained row and focuses its role', async () => {
  const { user } = await staffCreateReview();
  server.use(
    http.post('*/api/v1/users', () =>
      HttpResponse.json(
        {
          errors: {
            'Access.Assignments[0].Role': ['Synthetic role rejected'],
          },
        },
        { status: 400 },
      ),
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  const role = await screen.findByLabelText('Vai trò tại khu trọ 1');
  await waitFor(() => expect(role).toHaveFocus());
  expect(role).toHaveAttribute('aria-invalid', 'true');
  expect(role).toHaveAccessibleDescription('Synthetic role rejected');
  expect(role).toHaveTextContent('Quản lý');
});

test('Owner switches preserve property drafts and review edits return directly to confirmation', async () => {
  const { user } = await staffCreateReview();
  await user.click(screen.getByRole('button', { name: 'Sửa quyền truy cập' }));
  await user.click(screen.getByRole('radio', { name: 'Owner toàn hệ thống' }));
  await user.click(screen.getByRole('radio', { name: 'Theo khu trọ' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Vai trò tại khu trọ 1')).toHaveTextContent(
      'Quản lý',
    ),
  );
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(
    screen.getByRole('heading', { name: 'Xác nhận tài khoản mới' }),
  ).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sửa tài khoản' }));
  await user.clear(screen.getByLabelText('Tên hiển thị'));
  await user.type(screen.getByLabelText('Tên hiển thị'), 'Tên đã sửa');
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  expect(screen.getByText('Tên đã sửa')).toBeVisible();
  await user.click(screen.getByText(/Xem quyền từ vai trò/));
  expect(
    screen.getByRole('heading', { name: 'Hóa đơn', level: 4 }),
  ).toBeVisible();
});

test('Owner submission excludes retained property assignments from the request', async () => {
  const { user } = await staffCreateReview();
  await user.click(screen.getByRole('button', { name: 'Sửa quyền truy cập' }));
  await user.click(screen.getByRole('radio', { name: 'Owner toàn hệ thống' }));
  await user.click(screen.getByRole('button', { name: 'Trở lại xác nhận' }));
  const payloads: any[] = [];
  server.use(
    http.post('*/api/v1/users', async ({ request }) => {
      payloads.push(await request.json());

      return HttpResponse.json({ code: 'duplicate_resource' }, { status: 409 });
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() => expect(payloads).toHaveLength(1));
  expect(payloads[0].access).toEqual({ isGlobalOwner: true, assignments: [] });
  expect(payloads[0]).not.toHaveProperty('draftId');
});

test('creation cooldown clears submitted secrets, allows draft correction, and never auto-replays', async () => {
  const { user } = await ownerCreateReview();
  const writes = vi.fn();
  server.use(
    http.post('*/api/v1/users', () => {
      writes();

      return HttpResponse.json(
        {},
        { status: 429, headers: { 'Retry-After': '1' } },
      );
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Tạo tài khoản' }),
    ).toBeDisabled(),
  );
  await user.click(screen.getByRole('button', { name: 'Sửa tài khoản' }));
  expect(screen.getByLabelText('Mật khẩu ban đầu')).toHaveValue('');
  await user.type(
    screen.getByLabelText('Mật khẩu ban đầu'),
    'Synthetic-New-123!',
  );
  await user.type(
    screen.getByLabelText('Xác nhận mật khẩu'),
    'Synthetic-New-123!',
  );
  await waitFor(
    () =>
      expect(
        screen.getByRole('button', { name: 'Trở lại xác nhận' }),
      ).toBeEnabled(),
    { timeout: 3000 },
  );
  expect(writes).toHaveBeenCalledTimes(1);
});

test('cancel uses the shared discard guard and preserves the account draft when staying', async () => {
  const { user, router } = await mount('/app/users/new?scope=all');
  const email = await screen.findByLabelText('Email đăng nhập');
  await user.type(email, 'retained@example.test');
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
  await screen.findByRole('alertdialog');
  await user.click(screen.getByRole('button', { name: 'Ở lại' }));
  expect(email).toHaveValue('retained@example.test');
  await user.click(screen.getByRole('button', { name: 'Hủy' }));
  await user.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
  await waitFor(() =>
    expect(router.state.location.pathname).toBe('/app/users'),
  );
});

test('embedded access preserves its role draft through Owner toggles', async () => {
  const { user } = await mount(`/app/users/${manager}?scope=all&tab=access`);
  const owner = await screen.findByRole('checkbox', {
    name: 'Owner toàn hệ thống',
  });
  await waitFor(() => expect(owner).toBeEnabled());
  await user.click(screen.getByLabelText('Vai trò tại khu trọ 1'));
  await user.click(screen.getByRole('option', { name: 'Thu ngân/Kế toán' }));
  await user.click(owner);
  expect(
    screen.queryByRole('group', { name: 'Khu trọ 1' }),
  ).not.toBeInTheDocument();
  await user.click(owner);
  expect(screen.getByLabelText('Vai trò tại khu trọ 1')).toHaveTextContent(
    'Thu ngân/Kế toán',
  );
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeEnabled();
});
