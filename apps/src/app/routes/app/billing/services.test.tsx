import { within } from '@testing-library/react';

import {
  mount,
  seedElectricity,
  serviceId,
} from '@/app/__tests__/billing-harness';
import { mockServices } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

describe('services list', () => {
  test('adds electricity with its usual name, code and first price, already applying', async () => {
    const { user, router } = await mount();

    await screen.findByText('Chưa có dịch vụ');
    await user.click(
      screen.getAllByRole('button', { name: 'Thêm dịch vụ' })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByLabelText('Tên dịch vụ')).toHaveValue('Điện');
    expect(dialog.getByLabelText(/Mã dịch vụ/)).toHaveValue('DIEN');
    // The price is part of the service, so it cannot be left out.
    await user.click(dialog.getByRole('button', { name: 'Thêm dịch vụ' }));
    expect(
      await dialog.findByText('Nhập số tiền là số nguyên, đơn vị đồng.'),
    ).toBeInTheDocument();
    await user.type(dialog.getByLabelText(/Đơn giá/), '3.500');
    await user.click(dialog.getByRole('button', { name: 'Thêm dịch vụ' }));

    expect(await screen.findByRole('heading', { name: 'Điện' })).toBeVisible();
    expect(router.state.location.pathname).toBe(
      `/app/billing/services/${mockServices[0]!.id}`,
    );
    expect(mockServices[0]!.series[0]!.versions[0]).toMatchObject({
      method: 'metered_room',
      unitPrice: 3500,
      status: 'active',
    });
  });

  test('locks a utility the Property already has', async () => {
    seedElectricity();
    const { user } = await mount();

    await screen.findByRole('table', { name: 'Danh sách dịch vụ' });
    await user.click(screen.getByRole('button', { name: 'Thêm dịch vụ' }));
    const dialog = within(await screen.findByRole('dialog'));

    expect(dialog.getByRole('radio', { name: /^Điện/ })).toBeDisabled();
    expect(dialog.getByRole('radio', { name: /^Nước/ })).toBeChecked();
    expect(dialog.getByLabelText('Tên dịch vụ')).toHaveValue('Nước');
  });

  test('shows the price in effect this month, or that there is none', async () => {
    seedElectricity([{ startMonth: '2026-01', unitPrice: 3500 }]);
    seedElectricity([], {
      id: '90000000-0000-4000-8000-000000000002',
      code: 'NUOC',
      name: 'Nước',
      category: 'water',
    });
    await mount();

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách dịch vụ' }),
    );
    expect(table.getByText(/3\.500/)).toBeInTheDocument();
    expect(table.getByText('/ kWh')).toBeInTheDocument();
    expect(table.getByText('Chưa có giá')).toBeInTheDocument();
    expect(table.getByRole('link', { name: /Điện/ })).toHaveAttribute(
      'href',
      expect.stringContaining(serviceId),
    );
  });

  test('a Cashier reads the list without adding', async () => {
    seedElectricity();
    await mount(undefined, 'cashier');

    await screen.findByRole('table', { name: 'Danh sách dịch vụ' });
    expect(
      screen.queryByRole('button', { name: 'Thêm dịch vụ' }),
    ).not.toBeInTheDocument();
  });
});
