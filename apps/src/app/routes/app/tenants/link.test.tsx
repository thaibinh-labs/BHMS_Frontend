import { within } from '@testing-library/react';

import { P, list, mount, table, unmount } from '@/app/__tests__/tenant-harness';
import { fixtureIds, mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { screen, userEvent } from '@/testing/test-utils';

describe('linking', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const phuc = '60000000-0000-4000-8000-000000000003';
  const grantManage = () =>
    mockRoles
      .find((role) => role.name === 'Manager')!
      .capabilities.push('tenant.manage');

  const shareAn = () => {
    mockTenants
      .find((tenant) => tenant.id === an)!
      .propertyIds.push(fixtureIds.propertyB);
  };

  // Extra page actions sit in the overflow menu while the layout has no measured width.
  const chooseAction = async (
    user: ReturnType<typeof userEvent.setup>,
    name: string,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: /^Thêm thao tác trang$/ }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  const linkPage = `/app/tenants/link?propertyId=${P}`;
  const linkTable = () =>
    screen.findByRole('table', { name: 'Người thuê có thể liên kết' });

  test('the list offers the Owner the link page', async () => {
    const { user, router } = await mount();

    await chooseAction(user, 'Liên kết người thuê có sẵn');

    expect(await linkTable()).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/tenants/link');
  });

  test('the page lists the Tenants not linked here and links one', async () => {
    const { user, router } = await mount(linkPage);

    const rows = within(await linkTable());
    expect(rows.getByText('Lê Hoàng Phúc')).toBeInTheDocument();
    expect(rows.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();

    await user.click(
      rows.getByRole('button', {
        name: 'Liên kết Lê Hoàng Phúc với khu trọ này',
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lê Hoàng Phúc' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/app/tenants/${phuc}`);
    expect(await screen.findByText('Hồ sơ dùng chung')).toBeInTheDocument();
  });

  test('typing narrows the list after a pause and sends the Property to leave out', async () => {
    const scoped: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/api/v1/tenants/search'))
        scoped.push(await request.clone().json());
    });
    const { user } = await mount(linkPage);
    await linkTable();

    await user.type(screen.getByLabelText('Họ và tên'), 'zzz');

    expect(
      await screen.findByText('Không tìm thấy người thuê phù hợp'),
    ).toBeInTheDocument();
    expect(scoped[0]).toMatchObject({ notLinkedToPropertyId: P });
    expect(scoped.at(-1)).toMatchObject({
      fullName: 'zzz',
      notLinkedToPropertyId: P,
    });
  });

  test('staff are not offered the link page', async () => {
    grantManage();
    await mount(linkPage, 'manager');

    expect(
      await screen.findByText('Không có quyền truy cập'),
    ).toBeInTheDocument();
  });

  test('staff with tenant.manage are not offered the link action', async () => {
    grantManage();
    await mount(list, 'manager');

    await table();
    expect(
      screen.getByRole('link', { name: 'Tạo người thuê' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Thêm thao tác trang$/ }),
    ).not.toBeInTheDocument();
  });

  test('ending a link returns to the list, where the Tenant no longer appears', async () => {
    shareAn();
    const { user, router } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, 'Kết thúc liên kết');
    const dialog = within(
      await screen.findByRole('dialog', {
        name: 'Kết thúc liên kết với khu trọ này',
      }),
    );
    await user.type(
      dialog.getByLabelText('Lý do (không bắt buộc)'),
      'Chuyển đi',
    );
    await user.click(dialog.getByRole('button', { name: 'Kết thúc liên kết' }));

    const rows = within(await table());
    expect(rows.getByText('Trần Thị Đào')).toBeInTheDocument();
    expect(rows.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/tenants');
    // The Tenant is no longer readable here, which must not read as a failed refresh.
    expect(await screen.findByText('Đã lưu thay đổi.')).toBeInTheDocument();
    expect(
      screen.queryByText(/Không thể xác thực lại dữ liệu/),
    ).not.toBeInTheDocument();
  });

  test('the last active link cannot be ended', async () => {
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, 'Kết thúc liên kết');
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Kết thúc liên kết' }));

    expect(
      await dialog.findByText(
        /Không kết thúc được liên kết: đây là liên kết đang hoạt động cuối cùng/,
      ),
    ).toBeInTheDocument();
  });

  test('a shared profile is read-only for staff and editable for the Owner', async () => {
    grantManage();
    shareAn();
    const detail = `/app/tenants/${an}?propertyId=${P}`;

    const staff = await mount(detail, 'manager');
    expect(await screen.findByText('Hồ sơ dùng chung')).toBeInTheDocument();
    // The action stays visible but blocked, with the reason on hand.
    expect(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByText('Chỉ Owner được sửa hồ sơ dùng chung.'),
    ).toBeInTheDocument();
    staff.router.navigate(`/app/tenants/${an}/edit?propertyId=${P}`);
    expect(
      await screen.findByText(/chỉ Owner được sửa hồ sơ\. Hãy nhờ Owner/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Họ và tên')).not.toBeInTheDocument();
    unmount?.();

    await mount(detail);
    expect(
      await screen.findByRole('link', { name: 'Sửa người thuê' }),
    ).toBeInTheDocument();
  });
});
