import { within } from '@testing-library/react';

import { P, mount, seedMeter, seedRoom } from '@/app/__tests__/billing-harness';
import { mockMeters } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const meters = `/app/billing/meters?propertyId=${P}`;

/** The list's own Room filter is behind the modal, so the only reachable one is the dialog's. */
const chooseRoom = async (
  user: Awaited<ReturnType<typeof mount>>['user'],
  code: string,
) => {
  await user.click(screen.getByRole('combobox', { name: 'Phòng' }));
  await user.click(
    await screen.findByRole('option', { name: new RegExp(`^${code}`) }),
  );
};

describe('meters list', () => {
  test('lists Meters with their latest reading and switches to the services', async () => {
    seedRoom();
    seedMeter();
    const { user, router } = await mount(meters);

    const table = within(
      await screen.findByRole('table', { name: 'Danh sách đồng hồ' }),
    );
    expect(table.getByRole('link', { name: '101-D' })).toBeInTheDocument();
    expect(table.getByText('100 kWh')).toBeInTheDocument();
    expect(table.getByText('Đang dùng')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Dịch vụ và giá' }));
    expect(router.state.location.pathname).toBe('/app/billing/services');
  });

  test('installs both Meters of a Room in one sitting', async () => {
    seedRoom();
    const { user } = await mount(meters);

    await screen.findByText('Chưa có đồng hồ');
    await user.click(
      screen.getAllByRole('button', { name: 'Thêm đồng hồ' })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    await chooseRoom(user, '101');
    expect(dialog.getByLabelText(/^Mã đồng hồ/)).toHaveValue('101-D');
    await user.type(dialog.getByLabelText(/^Chỉ số ban đầu/), '1200');
    await user.click(dialog.getByRole('button', { name: 'Lưu và thêm tiếp' }));

    // The Room's other utility comes next, with its own suggested code.
    expect(await dialog.findByText('Đã thêm: 101-D')).toBeInTheDocument();
    expect(dialog.getByRole('radio', { name: /^Nước/ })).toBeChecked();
    expect(dialog.getByLabelText(/^Mã đồng hồ/)).toHaveValue('101-N');
    expect(await dialog.findByRole('radio', { name: /^Điện/ })).toBeDisabled();
    await user.type(dialog.getByLabelText(/^Chỉ số ban đầu/), '35');
    await user.click(dialog.getByRole('button', { name: 'Thêm đồng hồ' }));

    await screen.findByRole('table', { name: 'Danh sách đồng hồ' });
    expect(mockMeters.map((meter) => [meter.code, meter.utility])).toEqual([
      ['101-D', 'electricity'],
      ['101-N', 'water'],
    ]);
    expect(mockMeters[0]!.readings[0]!.value).toBe(1200);
  });

  test('refuses an initial reading that is not a whole number', async () => {
    seedRoom();
    const { user } = await mount(meters);

    await screen.findByText('Chưa có đồng hồ');
    await user.click(
      screen.getAllByRole('button', { name: 'Thêm đồng hồ' })[0]!,
    );
    const dialog = within(await screen.findByRole('dialog'));
    await chooseRoom(user, '101');
    await user.type(dialog.getByLabelText(/^Chỉ số ban đầu/), '12,5');
    await user.click(dialog.getByRole('button', { name: 'Thêm đồng hồ' }));

    expect(
      await dialog.findByText('Nhập chỉ số là số nguyên không âm.'),
    ).toBeInTheDocument();
    expect(mockMeters).toHaveLength(0);
  });

  test('a Cashier reads the Meters without adding', async () => {
    seedRoom();
    seedMeter();
    await mount(meters, 'cashier');

    await screen.findByRole('table', { name: 'Danh sách đồng hồ' });
    expect(
      screen.queryByRole('button', { name: 'Thêm đồng hồ' }),
    ).not.toBeInTheDocument();
  });
});
