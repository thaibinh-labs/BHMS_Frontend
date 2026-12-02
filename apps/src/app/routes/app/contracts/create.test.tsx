import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { mockRooms } from '@/testing/mocks/access-fixtures';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent } from '@/testing/test-utils';

describe('create draft', () => {
  const pickRoom = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(await screen.findByRole('button', { name: /Chọn phòng/ }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(await dialog.findByRole('button', { name: 'Chọn 101' }));
  };

  const pickHolder = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(
      screen.getByRole('button', { name: /Chọn người đứng tên/ }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      await dialog.findByRole('button', { name: 'Chọn Nguyễn Văn An' }),
    );
  };

  test('Cancel on an untouched form returns to the Contract list', async () => {
    const { user, router } = await mount(`/app/contracts/new?propertyId=${P}`);
    const actions = within(
      await screen.findByRole('group', { name: 'Thao tác biểu mẫu' }),
    );

    await user.click(actions.getByRole('button', { name: 'Hủy' }));

    expect(router.state.location.pathname).toBe('/app/contracts');
  });

  test('creates a draft with the Room price as the starting rent and opens it', async () => {
    mockRooms.push({
      id: '50000000-0000-4000-8000-000000000001',
      propertyId: P,
      code: '101',
      typeLabel: 'Standard',
      area: null,
      currentRentalAmount: '3500000',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'available',
      version: 1,
    });
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/contracts'))
        bodies.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });
    });
    const { user, router } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);
    expect(screen.getByLabelText('Tiền thuê (VND)')).toHaveValue('3 500 000');
    // The deposit starts as one month of rent.
    expect(screen.getByLabelText('Tiền cọc thỏa thuận (VND)')).toHaveValue(
      '3 500 000',
    );

    await pickHolder(user);

    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    expect((await screen.findAllByText(/^HD-.+-0001$/)).length).toBeGreaterThan(
      0,
    );
    expect(router.state.location.pathname).toMatch(
      /^\/app\/contracts\/[0-9a-f-]{36}$/,
    );
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toMatchObject({
      key: expect.any(String),
      body: {
        startDate: '2026-12-01',
        rentAmount: 3500000,
        billingDay: null,
        agreedDepositAmount: 3500000,
      },
    });
    expect(mockContracts).toHaveLength(1);
    // The holder is saved as the first occupant, so the overview is the next screen.
    await vi.waitFor(() =>
      expect(mockContracts[0].occupants).toEqual([
        {
          tenantId: '60000000-0000-4000-8000-000000000001',
          plannedStartDate: '2026-12-01',
        },
      ]),
    );
  });

  test('a holder who does not live there is not saved as an occupant', async () => {
    mockRooms.push({
      id: '50000000-0000-4000-8000-000000000001',
      propertyId: P,
      code: '101',
      typeLabel: 'Standard',
      area: null,
      currentRentalAmount: '3500000',
      capacity: 2,
      buildingId: null,
      floorId: null,
      status: 'available',
      version: 1,
    });
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);
    await pickHolder(user);
    await user.click(
      screen.getByRole('checkbox', { name: 'Người này cũng ở tại phòng' }),
    );
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    await user.click(screen.getByRole('button', { name: 'Lưu nháp' }));

    await vi.waitFor(() => expect(mockContracts).toHaveLength(1));
    expect(mockContracts[0].occupants ?? []).toEqual([]);
  });

  test('the summary says what is missing, and the deposit follows the rent until it is set', async () => {
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    const summary = within(
      await screen.findByRole('region', { name: 'Tóm tắt' }),
    );
    expect(summary.getByText('Ngày thu tiền')).toBeInTheDocument();
    expect(summary.getAllByText('Chưa nhập').length).toBeGreaterThan(0);
    expect(summary.getAllByText('Chưa chọn').length).toBeGreaterThan(0);

    const deposit = screen.getByLabelText('Tiền cọc thỏa thuận (VND)');
    await user.type(screen.getByLabelText('Tiền thuê (VND)'), '3200000');
    expect(deposit).toHaveValue('3 200 000');
    await user.click(screen.getByRole('button', { name: '2 tháng tiền thuê' }));
    expect(deposit).toHaveValue('6 400 000');
    await user.type(screen.getByLabelText('Tiền thuê (VND)'), '0');
    // Once set by hand, the deposit stays.
    expect(deposit).toHaveValue('6 400 000');
    await user.click(screen.getByRole('button', { name: 'Không cọc' }));
    expect(deposit).toHaveValue('0');
    expect(summary.getByText('Không cọc')).toBeInTheDocument();
  });

  test('the room modal searches by code and keeps the choice on the field', async () => {
    seed();
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await user.click(await screen.findByRole('button', { name: /Chọn phòng/ }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByRole('button', { name: 'Tất cả' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.type(dialog.getByLabelText('Tìm theo mã phòng'), 'zzz');
    expect(
      await dialog.findByText('Không có phòng phù hợp'),
    ).toBeInTheDocument();
    await user.clear(dialog.getByLabelText('Tìm theo mã phòng'));
    await user.click(await dialog.findByRole('button', { name: 'Chọn 101' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Phòng 101/ }),
    ).toBeInTheDocument();
  });

  test('the period shows years, months and days once both dates are set', async () => {
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await user.type(await screen.findByLabelText('Ngày bắt đầu'), '2026-12-01');
    expect(screen.getByText('Không thời hạn')).toBeInTheDocument();
    await user.type(
      screen.getByLabelText('Ngày kết thúc dự kiến'),
      '2028-02-15',
    );
    expect(
      (await screen.findAllByText('1 năm 2 tháng 15 ngày')).length,
    ).toBeGreaterThan(0);
  });

  test('a Room with a Contract in force says the new one can only be signed later', async () => {
    seed({
      id: '70000000-0000-4000-8000-000000000002',
      code: 'HD-TRO01-0002',
      status: 'active',
      startDate: '2026-01-01',
      plannedEndDate: '2026-12-31',
    });
    const { user } = await mount(`/app/contracts/new?propertyId=${P}`);

    await pickRoom(user);

    expect(
      await screen.findByText(/Phòng đang có HD-TRO01-0002 hiệu lực/),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-12-01');
    expect(
      await screen.findByText(/Ngày bắt đầu không sau ngày kết thúc dự kiến/),
    ).toBeInTheDocument();
  });
});
