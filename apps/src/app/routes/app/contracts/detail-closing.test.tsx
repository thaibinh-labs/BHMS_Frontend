import { within } from '@testing-library/react';

import { P, mount, seed } from '@/app/__tests__/contract-harness';
import { businessToday } from '@/lib/business-date';
import { mockRooms } from '@/testing/mocks/access-fixtures';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen, userEvent } from '@/testing/test-utils';

describe('cancel and close', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;
  const held = {
    id: '80000000-0000-4000-8000-000000000001',
    amount: 3000000,
    collectedOn: '2026-11-02',
    method: 'cash' as const,
    reference: null,
    status: 'held' as const,
    voidReason: null,
    voidedAt: null,
    recordedAt: '2026-11-02T03:00:00Z',
  };

  const choose = async (
    user: ReturnType<typeof userEvent.setup>,
    name: RegExp,
  ) => {
    await user.click(
      await screen.findByRole('button', { name: 'Thêm thao tác trang' }),
    );
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  test('cancels a draft with a required reason and keeps it for lookup', async () => {
    seed();
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/cancel'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await choose(user, /Hủy hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Hủy hợp đồng' }));
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    expect(bodies).toHaveLength(0);

    await user.type(dialog.getByLabelText('Lý do'), 'Khách đổi ý');
    await user.click(dialog.getByRole('button', { name: 'Hủy hợp đồng' }));

    expect(await screen.findByText('Đã hủy')).toBeInTheDocument();
    expect(bodies).toEqual([{ reason: 'Khách đổi ý', version: 1 }]);
    expect(screen.getByText('Khách đổi ý')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm thao tác trang' }),
    ).not.toBeInTheDocument();
  });

  test('a standing deposit blocks the cancel and points to the deposit', async () => {
    seed({ deposits: [{ ...held, status: 'collected' }] });
    const { user } = await mount(detail);

    await choose(user, /Hủy hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Cần hủy khoản cọc trước')).toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: 'Hủy hợp đồng' }),
    ).not.toBeInTheDocument();

    expect(
      dialog.queryByRole('button', { name: 'Mở tab Tiền cọc' }),
    ).not.toBeInTheDocument();
    expect(mockContracts[0].status).toBe('draft');
  });

  test('closes an active Contract, returns the Room and keeps the deposit held', async () => {
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: '2026-11-05',
      occupantsActive: true,
      deposits: [held],
    });
    mockRooms[0].status = 'occupied';
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/close'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText(/Tiền cọc đang giữ/)).toBeInTheDocument();
    expect(
      dialog.getByText('Chưa có dữ liệu công nợ ở bản này.'),
    ).toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: /hoàn|trừ/ }),
    ).not.toBeInTheDocument();

    await user.click(dialog.getByRole('radio', { name: 'Ngừng cho thuê' }));
    await user.type(dialog.getByLabelText('Lý do'), 'Hết thuê');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(await screen.findByText('Đã kết thúc')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        actualEndDate: businessToday(),
        roomTarget: 'inactive',
        reason: 'Hết thuê',
        version: 1,
        readings: [],
      },
    ]);
    expect(mockRooms[0].status).toBe('inactive');
    expect(mockContracts[0].deposits?.[0].status).toBe('held');
  });

  test('a moved-in Contract asks a move-out reading for each Meter of the Room', async () => {
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: '2026-11-05',
      occupantsActive: true,
      deposits: [held],
      handoverMeters: [
        {
          meterId: '90000000-0000-4000-8000-000000000001',
          code: 'E-101',
          utility: 'electricity',
          unit: 'kwh',
          kind: 'room',
          latestReadingDate: '2026-11-05',
          latestValue: 120,
        },
      ],
    });
    mockRooms[0].status = 'occupied';
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/close'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Hết thuê');
    const reading = dialog.getByLabelText('E-101 (kwh)');
    await user.type(reading, '110');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));
    expect(
      await dialog.findByText('Chỉ số không được nhỏ hơn lần ghi trước (120).'),
    ).toBeInTheDocument();
    expect(bodies).toHaveLength(0);

    await user.clear(reading);
    await user.type(reading, '150');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(await screen.findByText('Đã kết thúc')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        actualEndDate: businessToday(),
        roomTarget: 'available',
        reason: 'Hết thuê',
        version: 1,
        readings: [
          { meterId: '90000000-0000-4000-8000-000000000001', value: 150 },
        ],
      },
    ]);
  });

  test('a Contract nobody moved into cannot take the Room out of service', async () => {
    seed({ status: 'active', startDate: '2026-11-01', deposits: [held] });
    mockRooms[0].status = 'pending_move_in';
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByRole('radio', { name: 'Ngừng cho thuê' }),
    ).toBeDisabled();
    expect(
      dialog.getByText('Chưa ai dọn vào nên sẽ không ghi nhận lượt ở nào.'),
    ).toBeInTheDocument();

    await user.type(dialog.getByLabelText('Lý do'), 'Không dọn vào');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(await screen.findByText('Đã kết thúc')).toBeInTheDocument();
    expect(mockRooms[0].status).toBe('available');
    expect(mockContracts[0].occupantStatus).toBe('cancelled');
  });

  test('an end date before the move-in day is stopped before any request', async () => {
    seed({
      status: 'active',
      startDate: '2026-11-01',
      movedInOn: businessToday(),
      occupantsActive: true,
      deposits: [held],
    });
    mockRooms[0].status = 'occupied';
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/close')) sent.push(request.url);
    });
    const { user } = await mount(detail);

    await choose(user, /Kết thúc hợp đồng/);
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(
      dialog.getByRole('button', { name: /Chọn ngày kết thúc/ }),
    );
    await user.keyboard('{ArrowLeft}{ArrowLeft}{Enter}');
    await user.type(dialog.getByLabelText('Lý do'), 'Sai ngày');
    await user.click(dialog.getByRole('button', { name: 'Kết thúc hợp đồng' }));

    expect(
      await dialog.findByText(
        /Không được trước ngày bắt đầu hoặc ngày dọn vào/,
      ),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });
});
