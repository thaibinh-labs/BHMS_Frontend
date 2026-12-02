import { within } from '@testing-library/react';

import {
  P,
  mount,
  seedElectricity,
  serviceId,
} from '@/app/__tests__/billing-harness';
import { businessToday } from '@/lib/business-date';
import { mockServices } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const detail = `/app/billing/services/${serviceId}?propertyId=${P}`;
const thisMonth = businessToday().slice(0, 7);

type User = Awaited<ReturnType<typeof mount>>['user'];

/** Opens a select and picks one of its options. */
const choose = async (user: User, select: HTMLElement, name: string) => {
  await user.click(select);
  await user.click(await screen.findByRole('option', { name }));
};

const [year, month] = thisMonth.split('-');

describe('service detail', () => {
  test('adds a price and applies it in one step', async () => {
    seedElectricity();
    const { user } = await mount(detail);

    await user.click(
      (await screen.findAllByRole('button', { name: 'Thêm giá' }))[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    // Metered prices are quoted per kWh for electricity.
    expect(
      dialog.getByRole('combobox', { name: 'Cách tính' }),
    ).toHaveTextContent('Theo chỉ số đồng hồ');
    await user.type(dialog.getByLabelText(/Đơn giá/), '3.800');
    expect(
      dialog.getByText(/Từ tháng .* tính 3\.800/, { exact: false }),
    ).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Lưu và áp dụng' }));

    const table = within(
      await screen.findByRole('table', { name: 'Các mức giá của Giá chung' }),
    );
    expect(await table.findByText('Đã duyệt')).toBeInTheDocument();
    expect(table.getByText('Đang áp dụng')).toBeInTheDocument();
    expect(table.getByText(`${month}/${year}`)).toBeInTheDocument();
    expect(mockServices[0]!.series[0]!.versions[0]).toMatchObject({
      startMonth: thisMonth,
      unitPrice: 3800,
      status: 'active',
    });
  });

  test('asks for the price the method takes', async () => {
    seedElectricity();
    const { user } = await mount(detail);

    await user.click(
      (await screen.findAllByRole('button', { name: 'Thêm giá' }))[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    await choose(
      user,
      dialog.getByRole('combobox', { name: 'Cách tính' }),
      'Cố định theo phòng',
    );
    await user.click(dialog.getByRole('button', { name: 'Lưu nháp' }));
    expect(
      await dialog.findByText('Nhập số tiền là số nguyên, đơn vị đồng.'),
    ).toBeInTheDocument();

    // Included needs no price at all.
    await choose(
      user,
      dialog.getByRole('combobox', { name: 'Cách tính' }),
      'Đã bao gồm',
    );
    expect(dialog.queryByLabelText(/Số tiền/)).not.toBeInTheDocument();
  });

  test('changing an approved price needs a reason', async () => {
    seedElectricity([{ startMonth: '2026-01', unitPrice: 3500 }]);
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Sửa giá từ tháng 01/2026' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.clear(dialog.getByLabelText(/Đơn giá/));
    await user.type(dialog.getByLabelText(/Đơn giá/), '3600');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    expect(
      await dialog.findByText('Nhập lý do khi sửa giá đã duyệt.'),
    ).toBeInTheDocument();

    await user.type(dialog.getByLabelText('Lý do sửa giá đã duyệt'), 'Sai giá');
    await user.click(dialog.getByRole('button', { name: 'Lưu' }));
    await screen.findByText(/3\.600/);
    expect(mockServices[0]!.series[0]!.versions[0]!.unitPrice).toBe(3600);
  });

  test('a prepaid price list offers only prices known in advance', async () => {
    seedElectricity();
    mockServices[0]!.series[0]!.timing = 'prepaid';
    const { user } = await mount(detail);

    await user.click(
      (await screen.findAllByRole('button', { name: 'Thêm giá' }))[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    const method = dialog.getByRole('combobox', { name: 'Cách tính' });
    expect(method).toHaveTextContent('Cố định theo phòng');
    await user.click(method);
    await screen.findByRole('option', { name: 'Cố định theo phòng' });
    expect(
      screen.queryByRole('option', { name: 'Theo chỉ số đồng hồ' }),
    ).not.toBeInTheDocument();
  });

  test('cancels an approved price with a reason', async () => {
    seedElectricity([{ startMonth: '2026-01' }]);
    const { user } = await mount(detail);

    await user.click(
      await screen.findByRole('button', { name: 'Hủy giá từ tháng 01/2026' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Nhập nhầm');
    await user.click(dialog.getByRole('button', { name: 'Hủy giá' }));

    expect(await screen.findByText('Đã hủy')).toBeInTheDocument();
  });

  test('a Cashier reads the prices without changing them', async () => {
    seedElectricity([{ startMonth: '2026-01' }]);
    await mount(detail, 'cashier');

    await screen.findByRole('table', { name: 'Các mức giá của Giá chung' });
    expect(
      screen.queryByRole('button', { name: 'Thêm giá' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Sửa giá/ }),
    ).not.toBeInTheDocument();
  });
});
