import { within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { screen, userEvent } from '@/testing/test-utils';

describe('tenant and room views', () => {
  const an = '60000000-0000-4000-8000-000000000001';
  const living = () =>
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: '2026-11-05',
      occupantsActive: true,
      occupants: [{ tenantId: an, plannedStartDate: '2026-11-01' }],
    });

  const chooseAction = async (
    user: ReturnType<typeof userEvent.setup>,
    name: RegExp,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  test('the Tenant lists its Contracts by group with their stays', async () => {
    living();
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    // The profile is the default tab and the header says where the Tenant lives.
    expect(
      await screen.findByText(/Đang ở phòng 101 theo HD-TRO01-0001/),
    ).toBeInTheDocument();
    expect(screen.queryByText('Vai trò hợp đồng')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('tab', { name: /Lịch sử ở/ }),
    ).not.toBeInTheDocument();

    await user.click(await screen.findByRole('tab', { name: 'Hợp đồng' }));
    expect(
      await screen.findByRole('heading', { name: 'Đang hiệu lực' }),
    ).toBeInTheDocument();
    const link = await screen.findByRole('link', { name: 'HD-TRO01-0001' });
    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining(
        '/app/contracts/70000000-0000-4000-8000-000000000001',
      ),
    );
    expect(screen.getByText('Người đứng tên chính')).toBeInTheDocument();
    // The stay sits inside its Contract.
    expect(await screen.findByText('Đang ở')).toBeInTheDocument();
  });

  test('the stays failing keeps the Contracts and its own retry', async () => {
    living();
    server.use(
      http.get('*/tenants/:tenantId/occupancies', () =>
        HttpResponse.json(
          { title: 'Lỗi', code: 'unexpected_error' },
          { status: 500 },
        ),
      ),
    );
    await mount(`/app/tenants/${an}?propertyId=${P}&tab=hop-dong`);

    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Tải lại lượt ở' }),
    ).toBeInTheDocument();
  });

  test('a reader without contract.read gets no Contract tabs', async () => {
    living();
    const manager = mockRoles.find((role) => role.name === 'Manager');
    manager?.capabilities.splice(
      manager.capabilities.indexOf('contract.read'),
      1,
    );
    await mount(`/app/tenants/${an}?propertyId=${P}`, 'manager');

    await screen.findAllByText('Nguyễn Văn An');
    expect(
      screen.queryByRole('tab', { name: /Hợp đồng/ }),
    ).not.toBeInTheDocument();
  });

  test('a Tenant in an active Contract cannot be deactivated, and can after it ends', async () => {
    living();
    const { user } = await mount(`/app/tenants/${an}?propertyId=${P}`);

    await chooseAction(user, /Ngừng hoạt động/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Chuyển đi');
    await user.click(dialog.getByRole('button', { name: 'Ngừng hoạt động' }));

    expect(
      await dialog.findByText(/đang là thành viên của hợp đồng đang hiệu lực/),
    ).toBeInTheDocument();
    await user.click(
      dialog.getByRole('button', { name: 'Xem vai trò hợp đồng' }),
    );
    // The button takes the user to the Contracts tab, where the roles are listed.
    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toBeInTheDocument();
    expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
      'active',
    );
    mockContracts[0].status = 'ended';
    await chooseAction(user, /Ngừng hoạt động/);
    const retry = within(await screen.findByRole('dialog'));
    await user.type(retry.getByLabelText('Lý do'), 'Chuyển đi');
    await user.click(retry.getByRole('button', { name: 'Ngừng hoạt động' }));
    await vi.waitFor(() =>
      expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
        'inactive',
      ),
    );

    await chooseAction(user, /Kích hoạt lại/);
    const again = within(await screen.findByRole('dialog'));
    await user.type(again.getByLabelText('Lý do'), 'Quay lại');
    await user.click(again.getByRole('button', { name: 'Kích hoạt lại' }));
    await vi.waitFor(() =>
      expect(mockTenants.find((tenant) => tenant.id === an)?.status).toBe(
        'active',
      ),
    );
  });

  test('the Room shows its occupant count as a number and its Contract history', async () => {
    living();
    await mount(
      `/app/properties/${P}/rooms/50000000-0000-4000-8000-000000000001?propertyId=${P}`,
    );

    expect(
      await screen.findByRole('link', { name: 'HD-TRO01-0001' }),
    ).toHaveAttribute(
      'href',
      expect.stringContaining(
        '/app/contracts/70000000-0000-4000-8000-000000000001',
      ),
    );
    expect(screen.queryByText('Chưa có dữ liệu')).not.toBeInTheDocument();
    // The Contracts of the Room are grouped; one in force sits under its own heading.
    expect(
      screen.getByRole('heading', { name: 'Đang hiệu lực' }),
    ).toBeInTheDocument();
  });
});
