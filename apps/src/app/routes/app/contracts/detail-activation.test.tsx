import { within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';

import { P, holderId, mount, seed } from '@/app/__tests__/contract-harness';
import { businessToday } from '@/lib/business-date';
import { mockRooms } from '@/testing/mocks/access-fixtures';
import { mockContracts } from '@/testing/mocks/contract-handlers';
import { server } from '@/testing/mocks/server';
import { screen } from '@/testing/test-utils';

describe('activation', () => {
  const detail = `/app/contracts/70000000-0000-4000-8000-000000000001?propertyId=${P}`;
  const ready = (overrides: Parameters<typeof seed>[0] = {}) =>
    seed({
      status: 'pending_signature',
      startDate: '2026-11-01',
      occupants: [{ tenantId: holderId, plannedStartDate: '2026-11-01' }],
      deposits: [
        {
          id: '80000000-0000-4000-8000-000000000001',
          amount: 3000000,
          collectedOn: '2026-11-02',
          method: 'cash',
          reference: null,
          status: 'collected',
          voidReason: null,
          voidedAt: null,
          recordedAt: '2026-11-02T03:00:00Z',
        },
      ],
      ...overrides,
    });

  test('lists what is left to do, where it is fixed, and numbers the tabs', async () => {
    seed({ status: 'pending_signature' });
    const { user } = await mount(detail);

    expect(await screen.findByText('Có ít nhất 1 người ở')).toBeInTheDocument();
    expect(screen.getByText('Đã thu tiền cọc')).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: /Tiền cọc.*việc còn lại/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ký và kích hoạt' }),
    ).toBeDisabled();
    expect(screen.getByText('Còn 2 việc trước khi ký')).toBeInTheDocument();
    // The task names its tab; there is no extra link between tabs.
    expect(
      screen.queryByRole('button', { name: /^Đến / }),
    ).not.toBeInTheDocument();

    // A participant problem is fixed in the draft, so that task offers the way back.
    await user.click(screen.getByRole('button', { name: 'Mở lại để sửa' }));
    expect(await screen.findByText('Nháp')).toBeInTheDocument();
  });

  test('signs and activates without a move-in, then confirms the move-in later', async () => {
    ready();
    const bodies: { url: string; body: unknown }[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (/\/(activate|move-in)$/.test(request.url))
        bodies.push({ url: request.url, body: await request.clone().json() });
    });
    const { user } = await mount(detail);

    expect(await screen.findByText('Đã đủ điều kiện')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ký và kích hoạt' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(await screen.findByText('Đang hiệu lực')).toBeInTheDocument();
    expect(screen.getByText('Chờ dọn vào')).toBeInTheDocument();
    expect(bodies[0].body).toEqual({
      signedOn: businessToday(),
      moveInDate: null,
      version: 1,
      readings: [],
    });
    expect(mockContracts[0].deposits?.[0].status).toBe('held');

    await user.click(screen.getByRole('button', { name: 'Xác nhận dọn vào' }));
    const moveIn = within(await screen.findByRole('dialog'));
    await user.click(moveIn.getByRole('button', { name: 'Xác nhận dọn vào' }));

    await vi.waitFor(() =>
      expect(screen.queryByText('Chờ dọn vào')).not.toBeInTheDocument(),
    );
    expect(bodies[1].body).toEqual({
      moveInDate: businessToday(),
      version: 2,
      readings: [],
    });
    expect(mockRooms[0].status).toBe('occupied');
  });

  test('activates and moves everyone in on the same day', async () => {
    ready();
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/activate'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('radio', { name: 'Rồi' }));
    // The panel shows the Room's change before the click.
    const after = within(
      dialog.getByRole('region', { name: 'Sau khi xác nhận' }),
    );
    expect(after.getByText('Đang có người ở')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(await screen.findByText('Đang hiệu lực')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        signedOn: businessToday(),
        moveInDate: businessToday(),
        version: 1,
        readings: [],
      },
    ]);
    expect(mockRooms[0].status).toBe('occupied');
    expect(
      screen.queryByText(/phòng đang chờ dọn vào/),
    ).not.toBeInTheDocument();
  });

  test('moving in asks a reading for each Room Meter and sends it', async () => {
    ready({
      handoverMeters: [
        {
          meterId: '90000000-0000-4000-8000-000000000001',
          code: 'E-101',
          utility: 'electricity',
          unit: 'kwh',
          kind: 'room',
          latestReadingDate: '2026-10-31',
          latestValue: 100,
        },
      ],
    });
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith('/activate'))
        bodies.push(await request.clone().json());
    });
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.queryByLabelText('E-101 (kwh)')).not.toBeInTheDocument();
    await user.click(dialog.getByRole('radio', { name: 'Rồi' }));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));
    expect(await dialog.findByText('Nhập chỉ số.')).toBeInTheDocument();
    expect(bodies).toHaveLength(0);

    await user.type(dialog.getByLabelText('E-101 (kwh)'), '120');
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(await screen.findByText('Đang hiệu lực')).toBeInTheDocument();
    expect(bodies).toEqual([
      {
        signedOn: businessToday(),
        moveInDate: businessToday(),
        version: 1,
        readings: [
          { meterId: '90000000-0000-4000-8000-000000000001', value: 120 },
        ],
      },
    ]);
  });

  test('a signed date before the start is stopped before any request', async () => {
    ready({ startDate: '2026-12-01' });
    const sent: string[] = [];
    server.events.on('request:start', ({ request }) => {
      if (request.url.endsWith('/activate')) sent.push(request.url);
    });
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(
      await dialog.findByText('Không được trước ngày bắt đầu hợp đồng.'),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(0);
  });

  test('losing the Room to another Contract leaves the Contract pending and says so', async () => {
    ready();
    server.use(
      http.post('*/contracts/:contractId/activate', () =>
        HttpResponse.json(
          {
            title: 'Không thể hoàn tất yêu cầu.',
            code: 'lifecycle_conflict',
            detail: 'Phòng vừa được hợp đồng khác giữ.',
          },
          { status: 409 },
        ),
      ),
    );
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Ký và kích hoạt' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Ký và kích hoạt' }));

    expect(
      await dialog.findByText('Chưa kích hoạt được hợp đồng'),
    ).toBeInTheDocument();
    expect(mockContracts[0].status).toBe('pending_signature');
  });

  test('another active Contract on the Room blocks the Room task and is linked', async () => {
    ready();
    seed({
      id: '70000000-0000-4000-8000-000000000002',
      code: 'HD-TRO01-0002',
      status: 'active',
    });
    await mount(detail);

    expect(await screen.findByText(/Phòng 101 chưa trống/)).toBeInTheDocument();
    expect(
      await screen.findByRole('link', { name: 'Mở HD-TRO01-0002' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Ký và kích hoạt' }),
    ).toBeDisabled();
  });
});
