import { within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import { P, list, mount, table, unmount } from '@/app/__tests__/tenant-harness';
import { apiRoutes } from '@/lib/api-routes';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { mockTenants } from '@/testing/mocks/tenant-handlers';
import { screen } from '@/testing/test-utils';

describe('search list', () => {
  test('lists the Property Tenants and searches from the POST body only', async () => {
    const searches: { url: string; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.includes('/tenants/search'))
        searches.push({
          url: request.url,
          body: await request.clone().json(),
        });
    });
    const { user, router } = await mount();

    const rows = within(await table());
    expect(rows.getByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(rows.getByText('Trần Thị Đào')).toBeInTheDocument();
    expect(rows.getByText('Chưa cung cấp')).toBeInTheDocument();
    expect(rows.getAllByText('Đang hoạt động')).toHaveLength(2);
    expect(screen.queryByText('Lê Hoàng Phúc')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Họ và tên'), 'dao');
    await user.type(screen.getByLabelText('Số giấy tờ'), ' ');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));

    expect(await screen.findByText('Trần Thị Đào')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.queryByText('Nguyễn Văn An')).not.toBeInTheDocument(),
    );
    expect(searches.at(-1)?.body).toEqual({
      fullName: 'dao',
      phone: null,
      documentNumber: null,
      page: 1,
      pageSize: 20,
    });
    for (const { url } of searches) expect(new URL(url).search).toBe('');
    expect(router.state.location.search).toBe(`?propertyId=${P}`);

    server.events.removeAllListeners();
  });

  test('tells no matches apart from an empty Property, and clears the search', async () => {
    const { user } = await mount();
    await table();

    await user.type(screen.getByLabelText('Số điện thoại'), '09');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Số điện thoại cần ít nhất 3 chữ số.',
    );

    await user.type(screen.getByLabelText('Số điện thoại'), '999');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(
      await screen.findByText('Không tìm thấy người thuê phù hợp'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Xóa tìm kiếm' }));
    expect(
      within(await table()).getByText('Nguyễn Văn An'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Số điện thoại')).toHaveValue('');

    mockTenants.length = 0;
    unmount?.();
    await mount();
    expect(await screen.findByText('Chưa có người thuê')).toBeInTheDocument();
  });

  test('hides the document number criterion without tenant.sensitive.read', async () => {
    await mount(list, 'manager');

    await table();
    expect(screen.getByLabelText('Số điện thoại')).toBeInTheDocument();
    expect(screen.queryByLabelText('Số giấy tờ')).not.toBeInTheDocument();
  });

  test('shows the forbidden state without tenant.read', async () => {
    const cashier = mockRoles.find(
      (role) => role.name === 'CashierAccountant',
    )!;
    cashier.capabilities = cashier.capabilities.filter(
      (key) => key !== 'tenant.read',
    );
    await mount(list, 'cashier');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Không có quyền truy cập',
    );
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });

  test('offers a retry after a failed search, and shows the rate-limit wait', async () => {
    let failures = 2;
    server.use(
      http.post(`*${apiRoutes.tenants.search(':propertyId')}`, () =>
        failures-- > 0
          ? HttpResponse.json({}, { status: 500 })
          : HttpResponse.json(
              { code: 'http_error' },
              { status: 429, headers: { 'Retry-After': '42' } },
            ),
      ),
    );
    const { user } = await mount();

    await user.click(
      await screen.findByRole('button', { name: 'Thử lại' }, { timeout: 5000 }),
    );
    expect(
      (await screen.findAllByText('Hãy chờ 42 giây trước khi thử lại.')).length,
    ).toBeGreaterThan(0);
  });

  test('asks for a Property in the all-Properties scope', async () => {
    await mount('/app/tenants?scope=all');

    expect(await screen.findByText('Chọn một khu trọ')).toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
  });
});
