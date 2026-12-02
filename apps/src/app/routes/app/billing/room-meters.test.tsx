import { within } from '@testing-library/react';

import {
  P,
  mount,
  roomId,
  seedMeter,
  seedRoom,
} from '@/app/__tests__/billing-harness';
import { mockMeters } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const room = `/app/properties/${P}/rooms/${roomId}`;

describe('Meters on the Room detail', () => {
  test('lists the Room’s Meters and installs another with the Room fixed', async () => {
    seedRoom();
    seedMeter();
    const { user } = await mount(room);

    const section = within(
      await screen.findByRole('region', { name: 'Đồng hồ của phòng' }),
    );
    expect(await section.findByRole('link', { name: '101-D' })).toBeVisible();

    await user.click(section.getByRole('button', { name: 'Thêm đồng hồ' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Phòng 101')).toBeInTheDocument();
    expect(await dialog.findByRole('radio', { name: /^Điện/ })).toBeDisabled();
    await user.click(dialog.getByRole('radio', { name: /^Nước/ }));
    expect(dialog.getByLabelText(/^Mã đồng hồ/)).toHaveValue('101-N');
    await user.type(dialog.getByLabelText(/^Chỉ số ban đầu/), '12');
    await user.click(dialog.getByRole('button', { name: 'Thêm đồng hồ' }));

    expect(await section.findByRole('link', { name: '101-N' })).toBeVisible();
    expect(mockMeters[1]).toMatchObject({ roomId, utility: 'water' });
  });

  test('a Cashier sees the Meters without adding one', async () => {
    seedRoom();
    seedMeter();
    await mount(room, 'cashier');

    const section = within(
      await screen.findByRole('region', { name: 'Đồng hồ của phòng' }),
    );
    expect(await section.findByRole('link', { name: '101-D' })).toBeVisible();
    expect(
      section.queryByRole('button', { name: 'Thêm đồng hồ' }),
    ).not.toBeInTheDocument();
  });
});
