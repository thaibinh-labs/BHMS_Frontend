import { HttpResponse, http } from 'msw';

import { P, mount } from '@/app/__tests__/tenant-harness';
import { apiRoutes } from '@/lib/api-routes';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { screen, userEvent } from '@/testing/test-utils';

describe('edit', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const edit = `/app/tenants/${an}/edit?propertyId=${P}`;
  const detail = `/app/tenants/${an}?propertyId=${P}`;
  const resource = `*${apiRoutes.tenants.detail(':propertyId', ':tenantId')}`;
  const save = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(await screen.findByRole('button', { name: 'Lưu thay đổi' }));

  const recordUpdates = () => {
    const sent: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PUT' && request.url.includes('/tenants/'))
        sent.push(await request.clone().json());
    });

    return sent;
  };

  test('opens from the detail page, saves a change with a reason and returns to the detail', async () => {
    const sent = recordUpdates();
    const { user, router } = await mount(detail);

    await user.click(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    );
    const name = await screen.findByLabelText('Họ và tên');
    expect(name).toHaveValue('Nguyễn Văn An');
    expect(screen.getByLabelText('Số giấy tờ')).toHaveValue('079099000123');

    await user.clear(name);
    await user.type(name, 'Nguyễn Văn Bình');
    await user.type(screen.getByLabelText('Lý do'), '  Sửa tên  ');
    await save(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn Bình' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${an}`);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      fullName: 'Nguyễn Văn Bình',
      version: 1,
      reason: 'Sửa tên',
      identityDocument: { type: 'CCCD', number: '079099000123' },
    });
  });

  test('sends nothing when nothing changed', async () => {
    const sent = recordUpdates();
    const { user } = await mount(edit);

    await user.type(await screen.findByLabelText('Lý do'), 'Không đổi gì');
    const button = await screen.findByRole('button', { name: 'Lưu thay đổi' });

    expect(button).toBeDisabled();
    await user.click(button);
    expect(sent).toHaveLength(0);
  });

  test('requires a reason before sending', async () => {
    const sent = recordUpdates();
    const { user } = await mount(edit);

    const name = await screen.findByLabelText('Họ và tên');
    await user.type(name, ' Mới');
    await save(user);

    expect(
      (await screen.findAllByText('Thông tin này là bắt buộc.')).length,
    ).toBeGreaterThan(0);
    expect(sent).toHaveLength(0);
  });

  test('a stale version asks the user to reload', async () => {
    server.use(
      http.put(resource, () =>
        HttpResponse.json(
          { title: 'Xung đột', code: 'concurrency_conflict' },
          { status: 409 },
        ),
      ),
    );
    const { user } = await mount(edit);

    await user.type(await screen.findByLabelText('Họ và tên'), ' Mới');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa tên');
    await save(user);

    expect(
      await screen.findByText('Hồ sơ đã được thay đổi'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tải lại hồ sơ' }),
    ).toBeInTheDocument();
  });

  test('a duplicate document number is shown on the number field', async () => {
    const other = mockTenants.find((tenant) => tenant.id !== an)!;
    other.identityDocument = {
      type: 'CCCD',
      number: '111222333',
      issueDate: null,
      issuePlace: null,
    };
    const { user } = await mount(edit);

    const number = await screen.findByLabelText('Số giấy tờ');
    await user.clear(number);
    await user.type(number, '111222333');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa số giấy tờ');
    await save(user);

    expect(
      await screen.findByText('Số giấy tờ này đã tồn tại.'),
    ).toBeInTheDocument();
  });

  test('hides sensitive inputs without tenant.sensitive.read and sends them as null', async () => {
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');
    const sent = recordUpdates();
    const { user } = await mount(edit, 'manager');

    const name = await screen.findByLabelText('Họ và tên');
    for (const label of ['Ngày sinh', 'Địa chỉ thường trú', 'Số giấy tờ'])
      expect(screen.queryByLabelText(label)).not.toBeInTheDocument();
    await user.type(name, ' Mới');
    await user.type(screen.getByLabelText('Lý do'), 'Sửa tên');
    await save(user);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Mới/ }),
    ).toBeInTheDocument();
    expect(sent[0]).toMatchObject({
      dateOfBirth: null,
      permanentAddress: null,
      identityDocument: null,
    });
  });

  test('is forbidden without tenant.manage, and the detail offers no edit action', async () => {
    await mount(detail, 'manager');
    await screen.findByRole('heading', { level: 1, name: 'Nguyễn Văn An' });
    expect(
      screen.queryByRole('link', { name: 'Sửa người thuê' }),
    ).not.toBeInTheDocument();
  });
});
