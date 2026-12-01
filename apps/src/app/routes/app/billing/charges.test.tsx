import { within } from '@testing-library/react';

import {
  P,
  chargeLine,
  contractId,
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

const charges = `/app/billing/periods/${periodId}?propertyId=${P}&tab=phi`;
const laundry = '90000000-0000-4000-8000-000000000002';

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
        explanation: '0 × 20.000 đ',
      }),
    ],
  });
};

describe('charges and finalization', () => {
  test('lists what blocks the period and keeps it from being finalized', async () => {
    seedElectricity();
    seedRoom();
    seedMeter();
    seedPeriod(-1);
    seedCharges({
      blockers: [
        {
          serviceId: mockServices[0]!.id,
          serviceCode: 'DIEN',
          code: 'missing_reading',
        },
      ],
    });
    const { user, router } = await mount(charges);

    const blockers = within(
      await screen.findByRole('list', { name: 'Cần xử lý trước khi chốt' }),
    );
    expect(blockers.getByText(/thiếu chỉ số cuối kỳ/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Chốt kỳ' }),
    ).toHaveAccessibleDescription('Còn thiếu 1 chỉ số');

    // The way out opens the reading sheet on that Room.
    await user.click(blockers.getByRole('button', { name: 'Ghi chỉ số' }));
    expect(router.state.location.search).toContain('room=101');
    expect(
      await screen.findByRole('textbox', {
        name: 'Chỉ số mới, phòng 101, Điện',
      }),
    ).toBeInTheDocument();
  });

  test('enters a quantity, then corrects it with a reason', async () => {
    arrangeLaundry();
    const { user } = await mount(charges);

    await user.click(
      await screen.findByRole('button', { name: 'Xem phí của HD-TRO01-0001' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Nhập số lượng Giặt' }),
    );
    let dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Số lượng'), '3');
    expect(dialog.getByText(/Thành tiền: 60\.000/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    await user.click(
      await screen.findByRole('button', { name: 'Sửa số lượng Giặt' }),
    );
    dialog = within(await screen.findByRole('dialog'));
    await user.clear(dialog.getByLabelText('Số lượng'));
    await user.type(dialog.getByLabelText('Số lượng'), '2');
    await user.type(dialog.getByLabelText('Lý do'), 'Ghi nhầm');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));

    await screen.findByText(/^40\.000/);
    expect(mockCharges[periodId]![0]!.usages).toEqual([
      expect.objectContaining({ serviceId: laundry, quantity: 2 }),
    ]);
  });

  test('finalizes an ended Contract on its own', async () => {
    seedElectricity();
    seedPeriod(-1);
    seedCharges({ actualEndDate: '2026-01-10' });
    const { user } = await mount(charges);

    await user.click(await screen.findByRole('button', { name: 'Chốt riêng' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByText('Khi chốt kỳ, hợp đồng này không bị tính lại.'),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Chốt riêng' }));

    expect(await screen.findAllByText('Đã chốt')).not.toHaveLength(0);
    expect(mockCharges[periodId]![0]!.finalized).toBe(true);
    expect(mockPeriods[0]!.status).toBe('open');
  });

  test('finalizes a period with nothing left to do', async () => {
    seedElectricity();
    seedPeriod(-1);
    seedCharges();
    const { user } = await mount(charges);

    await user.click(await screen.findByRole('button', { name: 'Chốt kỳ' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(
      dialog.getByText(/Lưu cố định phí của 1 hợp đồng, tổng 157\.500/),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Chốt kỳ' }));

    expect(await screen.findAllByText('Đã chốt')).not.toHaveLength(0);
    expect(mockPeriods[0]).toMatchObject({ status: 'finalized' });
    expect(
      screen.queryByRole('button', { name: 'Chốt kỳ' }),
    ).not.toBeInTheDocument();
    expect(mockCharges[periodId]![0]!.contractId).toBe(contractId);
  });

  test('a Cashier reads the charges without changing them', async () => {
    arrangeLaundry();
    const { user } = await mount(charges, 'cashier');

    await user.click(
      await screen.findByRole('button', { name: 'Xem phí của HD-TRO01-0001' }),
    );
    expect(
      screen.queryByRole('button', { name: 'Nhập số lượng Giặt' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Chốt kỳ' }),
    ).not.toBeInTheDocument();
  });
});

describe('the month figures', () => {
  test('enters the service quantities beside the meter readings', async () => {
    arrangeLaundry();
    const { user } = await mount(
      `/app/billing/periods/${periodId}?propertyId=${P}`,
    );

    const sheet = within(
      await screen.findByRole('region', { name: 'Số lượng dịch vụ' }),
    );
    expect(
      screen.getByRole('tab', { name: /Nhập số liệu tháng/ }),
    ).toBeVisible();
    await user.type(
      await sheet.findByRole('textbox', { name: 'Số lượng Giặt phòng 101' }),
      '3',
    );
    expect(sheet.getByText(/^60\.000/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Lưu số lượng' }));

    expect(await screen.findByText('Đã lưu 1 số lượng.')).toBeInTheDocument();
    expect(await sheet.findByText('Đã ghi')).toBeInTheDocument();
    expect(mockCharges[periodId]![0]!.usages).toEqual([
      expect.objectContaining({ serviceId: laundry, quantity: 3 }),
    ]);
  });

  test('warns before finalizing a Contract with no charge or a quantity left empty', async () => {
    arrangeLaundry();
    seedCharges({
      contractId: '70000000-0000-4000-8000-000000000002',
      contractCode: 'HD-TRO01-0002',
      roomCode: '102',
      charges: [],
    });
    const { user } = await mount(charges);

    await user.click(await screen.findByRole('button', { name: 'Chốt kỳ' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Kiểm tra trước khi chốt')).toBeInTheDocument();
    expect(
      dialog.getByText(/Không có khoản phí thu sau nào cho: 102\./),
    ).toBeInTheDocument();
    expect(
      dialog.getByText('1 dòng số lượng chưa nhập sẽ được tính 0 ₫.'),
    ).toBeInTheDocument();
  });
});
