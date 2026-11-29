import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { mockRoles } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen } from '@/testing/test-utils';

describe('contract list', () => {
  test('tells an empty Property from a filtered result', async () => {
    const { user } = await mount();

    expect(await screen.findByText('Chưa có hợp đồng')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Mã hợp đồng'), 'HD-9');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    expect(
      await screen.findByText('Không có hợp đồng phù hợp'),
    ).toBeInTheDocument();
  });

  test('lists a Contract with its status and opens its detail', async () => {
    seed();
    const { user, router } = await mount();

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách hợp đồng' }),
    );
    expect(table.getByText('HD-TRO01-0001')).toBeInTheDocument();
    expect(table.getByText('Nháp')).toBeInTheDocument();
    expect(table.getByText(/Nguyễn Văn An/)).toBeInTheDocument();

    await user.click(table.getByRole('link', { name: 'HD-TRO01-0001' }));
    expect(
      await screen.findByRole('tab', { name: 'Điều khoản' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(
      '/app/contracts/70000000-0000-4000-8000-000000000001',
    );
  });

  test('keeps the holder name out of the URL and the request line', async () => {
    seed();
    const urls: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.includes('/contracts/search')) urls.push(request.url);
    });
    const { user, router } = await mount();
    await screen.findByRole('table', { name: 'Danh sách hợp đồng' });

    await user.type(screen.getByLabelText('Tên người đứng tên'), 'Nguyễn');
    await user.click(screen.getByRole('button', { name: 'Tìm kiếm' }));
    await screen.findByRole('table', { name: 'Danh sách hợp đồng' });

    expect(router.state.location.search).toBe(`?propertyId=${P}`);
    for (const url of urls) expect(new URL(url).search).toBe('');
  });

  test('a reader without contract.manage cannot start a draft', async () => {
    const { router } = await mount(
      `/app/contracts/new?propertyId=${P}`,
      'manager',
    );

    expect(
      await screen.findByRole('heading', { name: 'Tạo hợp đồng' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Tạo hợp đồng' }),
    ).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/app/contracts/new');
  });
});

describe('deposit list', () => {
  test('lists deposits of the Property with their status and links to the Contract', async () => {
    seed({
      deposits: [
        {
          id: '80000000-0000-4000-8000-000000000001',
          amount: 3000000,
          collectedOn: '2026-11-20',
          method: 'bank_transfer',
          reference: 'FT123',
          status: 'voided',
          voidReason: 'Ghi sai',
          voidedAt: '2026-11-21T03:00:00Z',
          recordedAt: '2026-11-20T03:00:00Z',
        },
      ],
    });
    await mount(`/app/contracts?propertyId=${P}&view=deposits`);

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách tiền cọc' }),
    );
    expect(table.getByText('HD-TRO01-0001')).toBeInTheDocument();
    expect(table.getByText('FT123')).toBeInTheDocument();
    expect(table.getByText('Chuyển khoản')).toBeInTheDocument();
    expect(table.getByText('Đã hủy')).toBeInTheDocument();
    expect(table.getByText('Ghi sai')).toBeInTheDocument();
  });

  test('a Cashier lands on the deposits and cannot create a Contract', async () => {
    const cashier = mockRoles.find((role) => role.name === 'CashierAccountant');
    cashier?.capabilities.push('contract.read', 'deposit.record');
    seed();
    await mount(`/app/contracts?propertyId=${P}`, 'cashier');

    expect(
      await screen.findByRole('search', { name: 'Tìm tiền cọc' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Tạo hợp đồng' }),
    ).not.toBeInTheDocument();
  });
});
