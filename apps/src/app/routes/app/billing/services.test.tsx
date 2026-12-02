import { within } from '@testing-library/react';

import {
  mount,
  seedElectricity,
  serviceId,
} from '@/app/__tests__/billing-harness';
import { mockServices } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const list = () => screen.findByRole('table', { name: 'Danh sách dịch vụ' });

describe('services list', () => {
  test('sets up electricity from its row with its usual name, code and first price', async () => {
    const { user, router } = await mount();

    const table = within(await list());
    expect(table.getAllByText('Chưa thiết lập')).toHaveLength(2);
    await user.click(table.getByRole('button', { name: 'Thiết lập Điện' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Thiết lập Điện' }),
    );
    expect(
      dialog.queryByRole('radio', { name: 'Nước' }),
    ).not.toBeInTheDocument();
    expect(dialog.getByLabelText('Tên dịch vụ')).toHaveValue('Điện');
    expect(dialog.getByLabelText(/Mã dịch vụ/)).toHaveValue('DIEN');
    // The price is part of the service, so it cannot be left out.
    await user.click(dialog.getByRole('button', { name: 'Thiết lập Điện' }));
    expect(
      await dialog.findByText('Nhập số tiền là số nguyên, đơn vị đồng.'),
    ).toBeInTheDocument();
    await user.type(dialog.getByLabelText(/Đơn giá/), '3.500');
    await user.click(dialog.getByRole('button', { name: 'Thiết lập Điện' }));

    expect(await screen.findByRole('heading', { name: 'Điện' })).toBeVisible();
    expect(router.state.location.pathname).toBe(
      `/app/billing/services/${mockServices[0]!.id}`,
    );
    expect(mockServices[0]).toMatchObject({ category: 'electricity' });
    expect(mockServices[0]!.series[0]!.versions[0]).toMatchObject({
      method: 'metered_room',
      unitPrice: 3500,
      status: 'active',
    });
  });

  test('adds another service from the header, without choosing a category', async () => {
    seedElectricity();
    const { user } = await mount();

    await list();
    await user.click(screen.getByRole('button', { name: 'Thêm dịch vụ' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Thêm dịch vụ' }),
    );
    expect(
      dialog.queryByRole('radio', { name: 'Điện' }),
    ).not.toBeInTheDocument();
    expect(dialog.getByLabelText('Tên dịch vụ')).toHaveValue('');
    await user.type(dialog.getByLabelText('Tên dịch vụ'), 'Giặt đồ');
    await user.type(dialog.getByLabelText(/Mã dịch vụ/), 'GIAT');
    await user.type(dialog.getByLabelText(/Số tiền/), '30000');
    await user.click(dialog.getByRole('button', { name: 'Thêm dịch vụ' }));

    await screen.findByRole('heading', { name: 'Giặt đồ' });
    expect(mockServices.at(-1)).toMatchObject({
      code: 'GIAT',
      category: 'other',
    });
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

    const table = within(await list());
    expect(table.getByText(/3\.500/)).toBeInTheDocument();
    expect(table.getByText('/ kWh')).toBeInTheDocument();
    expect(table.getByText('Chưa có giá')).toBeInTheDocument();
    expect(table.queryByText('Chưa thiết lập')).not.toBeInTheDocument();
    expect(table.getByRole('link', { name: 'Xem Điện' })).toHaveAttribute(
      'href',
      expect.stringContaining(serviceId),
    );
  });

  test('a Cashier reads the list without adding or setting up', async () => {
    seedElectricity();
    await mount(undefined, 'cashier');

    const table = within(await list());
    expect(table.getByText('Chưa thiết lập')).toBeInTheDocument();
    expect(
      table.queryByRole('button', { name: 'Thiết lập Nước' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Thêm dịch vụ' }),
    ).not.toBeInTheDocument();
  });
});
