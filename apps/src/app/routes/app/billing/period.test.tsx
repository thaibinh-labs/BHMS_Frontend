import { within } from '@testing-library/react';

import {
  P,
  mount,
  periodId,
  seedMeter,
  seedPeriod,
  seedRoom,
} from '@/app/__tests__/billing-harness';
import { mockMeters } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const detail = `/app/billing/periods/${periodId}?propertyId=${P}`;
const water = '91000000-0000-4000-8000-000000000002';

/** Room 101 with an electricity Meter at 100 and a water Meter at 10. */
const arrange = () => {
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

  return seedPeriod(-1);
};

const input = (utility: 'Điện' | 'Nước') =>
  screen.getByRole('textbox', { name: `Chỉ số mới, phòng 101, ${utility}` });

describe('reading sheet', () => {
  test('shows consumption as it is typed and checks the reading locally first', async () => {
    arrange();
    const { user } = await mount(detail);

    await screen.findByRole('region', { name: 'Bảng ghi chỉ số' });
    await user.type(input('Điện'), '145');
    expect(screen.getByText('45 kWh')).toBeInTheDocument();

    // Enter moves on to the next Meter, as on a paper list.
    await user.keyboard('{Enter}');
    expect(input('Nước')).toHaveFocus();
    await user.keyboard('8');
    await user.click(screen.getByRole('button', { name: 'Lưu chỉ số' }));

    expect(
      await screen.findByText('Chỉ số không được nhỏ hơn chỉ số trước (10).'),
    ).toBeInTheDocument();
    // The valid row is saved; the one below its previous reading stays typed with its reason.
    expect(input('Nước')).toHaveValue('8');
    expect(mockMeters[0]!.readings.at(-1)).toMatchObject({ value: 145 });
    expect(mockMeters[1]!.readings).toHaveLength(1);
  });

  test('saves the valid rows and reports the rejected ones', async () => {
    arrange();
    const { user } = await mount(detail);

    await screen.findByRole('region', { name: 'Bảng ghi chỉ số' });
    await user.type(input('Điện'), '145');
    await user.type(input('Nước'), '18');
    // The water Meter stops while the sheet is open.
    mockMeters[1]!.status = 'inactive';
    await user.click(screen.getByRole('button', { name: 'Lưu chỉ số' }));

    expect(
      await screen.findByText('Đã lưu 1 chỉ số, 1 dòng lỗi.'),
    ).toBeInTheDocument();
    expect(mockMeters[0]!.readings.at(-1)).toMatchObject({
      context: 'periodic',
      value: 145,
      billingPeriodId: periodId,
    });
  });

  test('corrects a recorded reading with a reason', async () => {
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

    await user.click(
      await screen.findByRole('button', { name: 'Sửa chỉ số 101-D' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    const value = dialog.getByLabelText(/^Chỉ số mới/);
    await user.clear(value);
    await user.type(value, '140');
    await user.type(dialog.getByLabelText('Lý do'), 'Đọc nhầm số');
    await user.click(dialog.getByRole('button', { name: 'Sửa chỉ số' }));

    await screen.findByText('140 kWh');
    const readings = mockMeters[0]!.readings;
    expect(readings.find((reading) => reading.value === 150)?.status).toBe(
      'superseded',
    );
    expect(readings.at(-1)).toMatchObject({
      value: 140,
      reason: 'Đọc nhầm số',
    });
  });

  test('a Cashier reads the sheet without typing', async () => {
    arrange();
    await mount(detail, 'cashier');

    await screen.findByRole('region', { name: 'Bảng ghi chỉ số' });
    expect(
      screen.queryByRole('textbox', { name: /^Chỉ số mới/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Lưu chỉ số' }),
    ).not.toBeInTheDocument();
  });
});
