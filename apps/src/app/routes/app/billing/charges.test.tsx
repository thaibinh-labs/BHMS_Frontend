import { within } from '@testing-library/react';

import {
  P,
  chargeLine,
  contractId,
  meterId,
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
  mockPeriods,
  mockServices,
} from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const detail = `/app/billing/periods/${periodId}?propertyId=${P}`;
const laundry = '90000000-0000-4000-8000-000000000002';
const row = 'HD-TRO01-0001';

/** Laundry by quantity, beside electricity, on one Contract of Room 101. */
const arrangeLaundry = () => {
  seedElectricity();
  mockServices.push({
    ...mockServices[0]!,
    id: laundry,
    code: 'GIAT',
    name: 'Giặt',
    category: 'other',
  });
  seedPeriod(-1);

  return seedCharges({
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
};

const table = async () =>
  within(
    await screen.findByRole('table', { name: 'Số liệu và phí theo hợp đồng' }),
  );

const openRow = async (
  user: Awaited<ReturnType<typeof mount>>['user'],
  label: string,
  verb = 'Nhập',
) => {
  await user.click(
    await screen.findByRole('button', {
      name: `${verb} số liệu phòng ${label}`,
    }),
  );

  return screen.findByRole('dialog');
};

describe('charges and finalization', () => {
  test('a Room with two Contracts shows each on its own row, the reading on the one at the end', async () => {
    const period = seedPeriod(-1);
    seedElectricity();
    seedRoom();
    seedMeter();
    const movedOut = `${period.code}-15`;
    seedCharges({
      actualEndDate: movedOut,
      charges: [
        chargeLine({
          quantity: 40,
          amount: 140000,
          segments: [
            {
              meterId,
              fromReadingId: '92000000-0000-4000-8000-000000000001',
              toReadingId: '92000000-0000-4000-8000-000000000031',
              fromValue: 100,
              toValue: 140,
              units: 40,
            },
          ],
        }),
      ],
    });
    seedCharges({
      contractId: '70000000-0000-4000-8000-000000000002',
      contractCode: 'HD-TRO01-0002',
      blockers: [
        {
          serviceId: mockServices[0]!.id,
          serviceCode: 'DIEN',
          code: 'missing_reading',
        },
      ],
    });
    const { user } = await mount(detail);

    const rows = (await table()).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent(`101 · ${row}`);
    expect(rows[1]).toHaveTextContent('140 kWh (+40)');
    expect(rows[2]).toHaveTextContent('101 · HD-TRO01-0002');
    expect(within(rows[2]!).getByText('Còn thiếu')).toBeInTheDocument();

    let dialog = within(await openRow(user, `101 · ${row}`));
    expect(dialog.getByText('Chỉ số trả phòng')).toBeInTheDocument();
    expect(dialog.queryByLabelText('Chỉ số mới Điện')).not.toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Đóng' }));

    dialog = within(await openRow(user, '101 · HD-TRO01-0002'));
    expect(dialog.getByLabelText('Chỉ số mới Điện')).toBeInTheDocument();
  });

  test('tells a missing price once and blocks finalizing', async () => {
    seedElectricity();
    seedPeriod(-1);
    const blocker = {
      serviceId: mockServices[0]!.id,
      serviceCode: 'DIEN',
      code: 'no_version',
    };
    seedCharges({ blockers: [blocker] });
    seedCharges({
      contractId: '70000000-0000-4000-8000-000000000002',
      contractCode: 'HD-TRO01-0002',
      roomCode: '102',
      blockers: [blocker],
    });
    await mount(detail);

    expect(
      await screen.findByText(/Chưa có giá áp dụng cho tháng này/),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Điện' })).toHaveLength(1);
    expect(
      screen.getByRole('button', { name: 'Chốt kỳ' }),
    ).toHaveAccessibleDescription('Còn 2 lỗi');
  });

  test('a Room without a Meter offers to add one', async () => {
    seedElectricity();
    seedPeriod(-1);
    seedCharges({
      charges: [],
      blockers: [
        {
          serviceId: mockServices[0]!.id,
          serviceCode: 'DIEN',
          code: 'no_meter',
        },
      ],
    });
    const { user } = await mount(detail);

    expect(await screen.findByText('Chưa có đồng hồ')).toBeInTheDocument();
    const dialog = within(await openRow(user, `101 · ${row}`));
    await user.click(dialog.getByRole('button', { name: 'Thêm đồng hồ' }));
    expect(
      await screen.findByRole('dialog', { name: /đồng hồ/i }),
    ).toBeInTheDocument();
  });

  test('corrects an entered quantity with a reason and shows the new charge', async () => {
    const contract = arrangeLaundry();
    contract.usages.push({
      id: '94000000-0000-4000-8000-000000000001',
      serviceId: laundry,
      quantity: 3,
    });
    const { user } = await mount(detail);

    const dialog = within(await openRow(user, `101 · ${row}`));
    expect(dialog.getByText('Phí tạm tính')).toBeInTheDocument();
    const quantity = dialog.getByLabelText(`Số lượng Giặt · ${row}`);
    await user.clear(quantity);
    await user.type(quantity, '2');
    // The charge follows the typed quantity before anything is saved.
    const charges = within(dialog.getByRole('table', { name: 'Phí tạm tính' }));
    expect(charges.getByText(/^2 × 20\.000/)).toBeInTheDocument();
    expect(charges.getByText(/^40\.000/)).toBeInTheDocument();
    expect(
      dialog.getByText('Theo số vừa nhập', { selector: 'p' }),
    ).toBeInTheDocument();
    await user.type(dialog.getByLabelText(/^Lý do sửa/), 'Ghi nhầm');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    expect(await (await table()).findByText('2')).toBeInTheDocument();
    expect(mockCharges[periodId]![0]!.usages).toEqual([
      expect.objectContaining({ serviceId: laundry, quantity: 2 }),
    ]);
  });

  test('finalizes an ended Contract on its own from its row', async () => {
    seedElectricity();
    seedPeriod(-1);
    seedCharges({ actualEndDate: '2026-01-10' });
    const { user } = await mount(detail);

    const dialog = within(await openRow(user, `101 · ${row}`));
    await user.click(dialog.getByRole('button', { name: 'Chốt riêng' }));
    const confirm = within(
      await screen.findByRole('dialog', { name: /Chốt riêng/ }),
    );
    expect(
      confirm.getByText('Khi chốt kỳ, hợp đồng này không bị tính lại.'),
    ).toBeInTheDocument();
    await user.click(confirm.getByRole('button', { name: 'Chốt riêng' }));

    expect(await (await table()).findByText('Đã chốt')).toBeInTheDocument();
    expect(mockCharges[periodId]![0]!.finalized).toBe(true);
    expect(mockPeriods[0]!.status).toBe('open');
  });

  test('finalizes a period with nothing left to do', async () => {
    seedElectricity();
    seedPeriod(-1);
    seedCharges();
    const { user } = await mount(detail);

    await user.click(await screen.findByRole('button', { name: 'Chốt kỳ' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByText(/Lưu cố định phí của 1 hợp đồng, tổng 157\.500/),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Chốt kỳ' }));

    expect(await (await table()).findByText('Đã chốt')).toBeInTheDocument();
    expect(mockPeriods[0]).toMatchObject({ status: 'finalized' });
    expect(
      screen.queryByRole('button', { name: 'Chốt kỳ' }),
    ).not.toBeInTheDocument();
    expect(mockCharges[periodId]![0]!.contractId).toBe(contractId);
  });

  test('a Cashier reads the charges without changing them', async () => {
    arrangeLaundry();
    const { user } = await mount(detail, 'cashier');

    const dialog = within(await openRow(user, `101 · ${row}`, 'Xem'));
    expect(dialog.getByText('Phí tạm tính')).toBeInTheDocument();
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      dialog.queryByRole('button', { name: 'Chốt riêng' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chốt kỳ' }),
    ).not.toBeInTheDocument();
  });
});

describe('before finalizing', () => {
  test('warns before finalizing a Contract with no charge, not about an empty quantity', async () => {
    arrangeLaundry();
    seedCharges({
      contractId: '70000000-0000-4000-8000-000000000002',
      contractCode: 'HD-TRO01-0002',
      roomCode: '102',
      charges: [],
    });
    const { user } = await mount(detail);

    await user.click(await screen.findByRole('button', { name: 'Chốt kỳ' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Kiểm tra trước khi chốt')).toBeInTheDocument();
    expect(
      dialog.getByText(/Không có khoản phí thu sau nào cho: 102\./),
    ).toBeInTheDocument();
    expect(dialog.queryByText(/số lượng chưa nhập/)).not.toBeInTheDocument();
  });
});
