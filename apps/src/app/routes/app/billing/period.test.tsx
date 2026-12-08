import { within } from '@testing-library/react';

import {
  P,
  chargeLine,
  mount,
  periodId,
  seedCharges,
  seedElectricity,
  seedMeter,
  seedPeriod,
  seedRoom,
} from '@/app/__tests__/billing-harness';
import {
  mockCharges,
  mockMeters,
  mockServices,
} from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const detail = `/app/billing/periods/${periodId}?propertyId=${P}`;
const water = '91000000-0000-4000-8000-000000000002';
const laundry = '90000000-0000-4000-8000-000000000002';

/** Room 101 with an electricity Meter at 100, a water Meter at 10 and laundry by quantity. */
const arrange = () => {
  seedElectricity();
  mockServices.push({
    ...mockServices[0]!,
    id: laundry,
    code: 'GIAT',
    name: 'Giặt',
    category: 'other',
  });
  seedRoom();
  seedMeter();
  seedMeter({
    id: water,
    code: '101-N',
    utility: 'water',
    readings: [
      {
        id: '92000000-0000-4000-8000-000000000011',
        context: 'initial',
        readingDate: '2026-01-01',
        value: 10,
        status: 'official',
        recordedAt: '2026-01-01T03:00:00Z',
      },
    ],
  });
  const period = seedPeriod(-1);
  seedCharges({
    charges: [
      chargeLine(),
      chargeLine({
        serviceId: laundry,
        serviceCode: 'GIAT',
        method: 'quantity',
        quantity: 0,
        unitPrice: 20000,
        amount: 0,
      }),
    ],
  });

  return period;
};

const openRoom = async (user: Awaited<ReturnType<typeof mount>>['user']) => {
  await user.click(
    await screen.findByRole('button', {
      name: 'Nhập số liệu phòng 101 · HD-TRO01-0001',
    }),
  );

  return screen.findByRole('dialog');
};

describe('the month by contract', () => {
  test('shows every figure of a Contract in one row', async () => {
    arrange();
    await mount(detail);

    const table = within(
      await screen.findByRole('table', {
        name: 'Số liệu và phí theo hợp đồng',
      }),
    );
    expect(
      await table.findByRole('columnheader', { name: 'Giặt' }),
    ).toBeVisible();
    const [, row] = table.getAllByRole('row');
    expect(row).toHaveTextContent('101');
    expect(within(row!).getAllByText('Còn thiếu')).toHaveLength(2);
    // An empty quantity is charged as zero, so it shows 0 and is not counted as missing.
    expect(within(row!).getByText('0')).toBeInTheDocument();
    expect(within(row!).getByText('Thiếu 2')).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'Chỉ số còn thiếu' }),
    ).toHaveTextContent('2');
  });

  test('tells the reading window with the days left, not the whole-month dates', async () => {
    // Last month's window closes on the 5th, so the test runs on the 3rd.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-03T03:00:00Z'));

    try {
      arrange();
      await mount(detail);

      expect(await screen.findByText('Ghi chỉ số')).toBeInTheDocument();
      expect(screen.getByText(/còn 3 ngày/)).toBeInTheDocument();
      expect(screen.queryByText('Thời gian')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  test("enters a Room's readings and quantity in its dialog", async () => {
    arrange();
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    await user.type(dialog.getByLabelText('Chỉ số mới Điện'), '145');
    expect(dialog.getByText('45 kWh')).toBeInTheDocument();
    await user.type(dialog.getByLabelText('Chỉ số mới Nước'), '18');
    await user.type(
      dialog.getByLabelText('Số lượng Giặt · HD-TRO01-0001'),
      '3',
    );
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    const table = within(
      await screen.findByRole('table', {
        name: 'Số liệu và phí theo hợp đồng',
      }),
    );
    expect(await table.findByText('Đủ')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockMeters[0]!.readings.at(-1)).toMatchObject({
      context: 'periodic',
      value: 145,
      billingPeriodId: periodId,
    });
    expect(mockMeters[1]!.readings.at(-1)).toMatchObject({ value: 18 });
    expect(mockCharges[periodId]![0]!.usages).toEqual([
      expect.objectContaining({ serviceId: laundry, quantity: 3 }),
    ]);
  });

  test('flags a reading below the previous one as it is typed and saves nothing', async () => {
    arrange();
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    await user.type(dialog.getByLabelText('Chỉ số mới Nước'), '8');
    expect(
      dialog.getByText('Chỉ số không được nhỏ hơn chỉ số trước (10).'),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(mockMeters[1]!.readings).toHaveLength(1);
  });

  test('the charge follows a reading as it is typed', async () => {
    arrange();
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    const charges = within(dialog.getByRole('table', { name: 'Phí tạm tính' }));
    expect(charges.getByText(/^45 kWh × 3\.500/)).toBeInTheDocument();
    await user.type(dialog.getByLabelText('Chỉ số mới Điện'), '150');

    expect(charges.getByText(/^50 kWh × 3\.500/)).toBeInTheDocument();
    // The line and the total, with laundry still at zero.
    expect(charges.getAllByText(/^175\.000/)).toHaveLength(2);
    expect(
      dialog.getByText('Theo số vừa nhập', { selector: 'p' }),
    ).toBeInTheDocument();
  });

  test('keeps a rejected reading in the dialog while the rest is saved', async () => {
    arrange();
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    await user.type(dialog.getByLabelText('Chỉ số mới Điện'), '145');
    await user.type(dialog.getByLabelText('Chỉ số mới Nước'), '18');
    // The water Meter stops while the dialog is open.
    mockMeters[1]!.status = 'inactive';
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    expect(
      await dialog.findByText('Đồng hồ đã ngừng hoặc đã được thay.'),
    ).toBeInTheDocument();
    expect(mockMeters[0]!.readings.at(-1)).toMatchObject({ value: 145 });
    expect(mockMeters[1]!.readings).toHaveLength(1);
  });

  test('corrects a recorded reading with one reason', async () => {
    const period = arrange();
    mockMeters[0]!.readings.push({
      id: '92000000-0000-4000-8000-000000000021',
      context: 'periodic',
      readingDate: period.endDate,
      value: 150,
      status: 'official',
      recordedAt: '2026-02-01T03:00:00Z',
      billingPeriodId: periodId,
    });
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    const value = dialog.getByLabelText('Chỉ số mới Điện');
    expect(value).toHaveValue('150');
    await user.clear(value);
    await user.type(value, '140');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(dialog.getByText('Nhập lý do sửa.')).toBeInTheDocument();
    await user.type(dialog.getByLabelText(/^Lý do sửa/), 'Đọc nhầm số');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    await screen.findByText(/^140 kWh/);
    const readings = mockMeters[0]!.readings;
    expect(readings.find((reading) => reading.value === 150)?.status).toBe(
      'superseded',
    );
    expect(readings.at(-1)).toMatchObject({
      value: 140,
      reason: 'Đọc nhầm số',
    });
  });

  test('saves a row and moves on to the next one still missing a figure', async () => {
    arrange();
    seedRoom('102', '50000000-0000-4000-8000-000000000002');
    seedMeter({
      id: '91000000-0000-4000-8000-000000000003',
      roomId: '50000000-0000-4000-8000-000000000002',
      code: '102-D',
    });
    const { user } = await mount(detail);

    const dialog = within(await openRoom(user));
    await user.type(dialog.getByLabelText('Chỉ số mới Điện'), '145');
    await user.click(dialog.getByRole('button', { name: 'Lưu và sang tiếp' }));

    expect(
      await screen.findByRole('dialog', { name: 'Số liệu phòng 102' }),
    ).toBeInTheDocument();
    expect(mockMeters[0]!.readings.at(-1)).toMatchObject({ value: 145 });
  });

  test('a Cashier views the figures without changing them', async () => {
    arrange();
    const { user } = await mount(detail, 'cashier');

    await user.click(
      await screen.findByRole('button', {
        name: 'Xem số liệu phòng 101 · HD-TRO01-0001',
      }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: 'Lưu' }),
    ).not.toBeInTheDocument();
  });
});
