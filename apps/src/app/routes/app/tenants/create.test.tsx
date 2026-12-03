import { HttpResponse, http } from 'msw';

import { P, list, mount, table, unmount } from '@/app/__tests__/tenant-harness';
import { businessToday } from '@/features/tenants/api/tenant-contracts';
import { apiRoutes } from '@/lib/api-routes';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { dayText, screen, userEvent } from '@/testing/test-utils';

describe('create', () => {
  const create = `/app/tenants/new?propertyId=${P}`;
  const collection = `*${apiRoutes.tenants.collection(':propertyId')}`;
  const submit = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole('button', { name: 'Tạo người thuê' }));
  const grantManage = () =>
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');

  /** Records create requests, answers with `responses` first, then lets the mock API answer. */
  const recordCreates = (...responses: Response[]) => {
    const sent: { key: string | null; body: unknown }[] = [];
    server.use(
      http.post(collection, async ({ request }) => {
        sent.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });

        return responses.shift();
      }),
    );

    return sent;
  };

  test('needs only the full name, then opens the new Tenant', async () => {
    const sent = recordCreates();
    const { user, router } = await mount();

    await user.click(
      await screen.findByRole('link', { name: 'Tạo người thuê' }),
    );
    await submit(user);
    expect(router.state.location.pathname).toBe('/app/tenants/new');
    expect(
      (await screen.findAllByText('Thông tin này là bắt buộc.')).length,
    ).toBeGreaterThan(0);
    expect(screen.getByLabelText('Họ và tên')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText('Họ và tên')).toHaveFocus();
    expect(sent).toHaveLength(0);

    await user.type(screen.getByLabelText('Họ và tên'), '  Phạm Thị Mới ');
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Phạm Thị Mới' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toMatch(
      /^\/app\/tenants\/[\da-f-]{36}$/,
    );
    expect(sent).toHaveLength(1);
    expect(sent[0].key).toMatch(/^[\da-f-]{36}$/);
    expect(sent[0].body).toEqual({
      fullName: 'Phạm Thị Mới',
      phone: null,
      email: null,
      gender: null,
      dateOfBirth: null,
      permanentAddress: null,
      occupation: null,
      workplaceOrSchool: null,
      note: null,
      emergencyContact: null,
      identityDocument: null,
    });
  });

  test('hides sensitive inputs without tenant.sensitive.read and sends none', async () => {
    grantManage();
    const sent = recordCreates();
    const { user } = await mount(create, 'manager');

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    expect(screen.getByLabelText('Số điện thoại')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Họ và tên người liên hệ'),
    ).toBeInTheDocument();
    for (const label of ['Ngày sinh', 'Địa chỉ thường trú', 'Số giấy tờ'])
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent[0].body).toMatchObject({
      dateOfBirth: null,
      permanentAddress: null,
      identityDocument: null,
    });
  });

  test('is forbidden without tenant.manage, and the list offers no create action', async () => {
    await mount(list, 'manager');
    await table();
    expect(
      screen.queryByRole('link', { name: 'Tạo người thuê' }),
    ).not.toBeInTheDocument();

    unmount?.();
    await mount(create, 'manager');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không có quyền truy cập',
    );
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
  });

  test('re-checks authority before the write', async () => {
    grantManage();
    const sent = recordCreates();
    const { user } = await mount(create, 'manager');
    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');

    mockRoles.find((role) => role.name === 'Manager')!.capabilities.pop();
    await submit(user);

    // The refreshed access removes the page's authority, so the form gives way.
    expect(await screen.findByText('Không có quyền truy cập')).toBeVisible();
    expect(sent).toHaveLength(0);
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
  });

  test('warns about a possible duplicate phone before create, without blocking it', async () => {
    const sent = recordCreates();
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await user.type(screen.getByLabelText('Số điện thoại'), '0901234567');
    await submit(user);

    expect(
      await screen.findByText('Số điện thoại có thể đã tồn tại'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Mở Nguyễn Văn An (tab mới)' }),
    ).toHaveAttribute('target', '_blank');
    expect(sent).toHaveLength(0);

    await submit(user);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(1);
  });

  test('shows a duplicate document on its field and offers a search by that number', async () => {
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Trùng');
    await user.click(screen.getByRole('combobox', { name: 'Loại giấy tờ' }));
    await user.click(await screen.findByRole('option', { name: 'CCCD' }));
    await user.type(screen.getByLabelText('Số giấy tờ'), '079099000123');
    await submit(user);

    expect(
      await screen.findByText('Số giấy tờ này đã tồn tại.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Số giấy tờ')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await user.click(
      screen.getByRole('button', { name: 'Tìm theo số giấy tờ này' }),
    );
    expect(
      await screen.findByRole('link', { name: 'Mở Nguyễn Văn An (tab mới)' }),
    ).toBeInTheDocument();
  });

  test('maps a server field error to its field and shows an unmapped one on the form', async () => {
    recordCreates(
      HttpResponse.json(
        {
          code: 'validation_failed',
          errors: {
            'EmergencyContact.Phone': ['Số liên hệ không hợp lệ.'],
            Unknown: ['Lỗi không gắn với trường nào.'],
          },
        },
        { status: 400 },
      ),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    const message = await screen.findByText('Số liên hệ không hợp lệ.', {
      selector: 'p',
    });
    expect(
      screen.getByLabelText('Số điện thoại người liên hệ'),
    ).toHaveAttribute('aria-describedby', expect.stringContaining(message.id));
    expect(
      screen.getByText('Lỗi không gắn với trường nào.', { selector: 'li' }),
    ).toBeInTheDocument();
  });

  test('picks dates with the shared date picker', async () => {
    const sent = recordCreates();
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await user.click(screen.getByRole('button', { name: 'Chọn ngày sinh' }));
    await user.click(await screen.findByRole('button', { name: 'Hôm nay' }));
    expect(dayText('Ngày sinh')).toBe(
      businessToday().split('-').reverse().join('/'),
    );
    await submit(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent[0].body).toMatchObject({ dateOfBirth: businessToday() });
  });

  test('shows a generic message when a 400 carries no field errors', async () => {
    recordCreates(
      HttpResponse.json({ code: 'validation_failed' }, { status: 400 }),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    expect(
      await screen.findByText('Kiểm tra lại thông tin rồi thử lại.', {
        selector: 'li',
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Họ và tên')).toBeEnabled();
  });

  test('shows the expired request on a lifecycle conflict and the retry time on 429', async () => {
    recordCreates(
      HttpResponse.json({ code: 'lifecycle_conflict' }, { status: 409 }),
      HttpResponse.json(
        { code: 'http_error' },
        { status: 429, headers: { 'Retry-After': '30' } },
      ),
    );
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);
    expect(
      await screen.findByText('Yêu cầu tạo đã hết hạn'),
    ).toBeInTheDocument();

    await submit(user);
    expect(
      (
        await screen.findAllByText(
          /Đã vượt giới hạn tạo người thuê\. Hãy chờ \d+ giây/,
        )
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole('button', { name: 'Tạo người thuê' }),
    ).toBeDisabled();
  });

  test('locks the form on an unknown outcome and resends with the same Idempotency-Key', async () => {
    const sent = recordCreates(HttpResponse.json({}, { status: 503 }));
    const { user } = await mount(create);

    await user.type(await screen.findByLabelText('Họ và tên'), 'Mới');
    await submit(user);

    expect(
      await screen.findByText('Chưa rõ kết quả tạo người thuê'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Họ và tên')).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Tạo người thuê' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Gửi lại yêu cầu' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mới' }),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(2);
    expect(sent[1].key).toBe(sent[0].key);
    expect(sent[1].body).toEqual(sent[0].body);
    expect(
      mockTenants.filter((tenant) => tenant.fullName === 'Mới'),
    ).toHaveLength(1);
  });
});
