import { within } from '@testing-library/react';

import {
  P,
  meterId,
  mount,
  seedMeter,
  seedRoom,
} from '@/app/__tests__/billing-harness';
import { mockMeters } from '@/testing/mocks/billing-handlers';
import { screen } from '@/testing/test-utils';

const detail = `/app/billing/meters/${meterId}?propertyId=${P}`;

describe('meter detail', () => {
  test('shows the Room, the utility and every reading', async () => {
    seedRoom();
    seedMeter();
    await mount(detail);

    expect(
      await screen.findByRole('heading', { name: '101-D' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '101' })).toHaveAttribute(
      'href',
      expect.stringContaining('/rooms/'),
    );
    const history = within(
      screen.getByRole('table', { name: 'Lịch sử chỉ số' }),
    );
    expect(history.getByText('Ban đầu')).toBeInTheDocument();
    expect(history.getByText('100 kWh')).toBeInTheDocument();
  });

  test('replaces a Meter with both readings and opens the new one', async () => {
    seedRoom();
    seedMeter();
    const { user, router } = await mount(detail);

    await screen.findByRole('heading', { name: '101-D' });
    await user.click(
      screen.getByRole('button', { name: /Thêm thao tác|Khác/ }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Thay đồng hồ' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getByText('Chỉ số gần nhất: 100 kWh')).toBeInTheDocument();

    await user.type(dialog.getByLabelText(/^Chỉ số cuối/), '90');
    await user.type(dialog.getByLabelText(/^Mã đồng hồ/), '101-D2');
    await user.type(dialog.getByLabelText('Lý do'), 'Đồng hồ hỏng');
    await user.click(dialog.getByRole('button', { name: 'Thay đồng hồ' }));
    expect(
      await dialog.findByText(
        'Chỉ số không được nhỏ hơn chỉ số gần nhất (100).',
      ),
    ).toBeInTheDocument();

    await user.clear(dialog.getByLabelText(/^Chỉ số cuối/));
    await user.type(dialog.getByLabelText(/^Chỉ số cuối/), '180');
    await user.click(dialog.getByRole('button', { name: 'Thay đồng hồ' }));

    expect(
      await screen.findByRole('heading', { name: '101-D2' }),
    ).toBeInTheDocument();
    const [old, replacement] = mockMeters;
    expect(old).toMatchObject({
      status: 'replaced',
      replacedByMeterId: replacement!.id,
    });
    expect(old!.readings.at(-1)).toMatchObject({
      context: 'replacement_out',
      value: 180,
    });
    expect(router.state.location.pathname).toBe(
      `/app/billing/meters/${replacement!.id}`,
    );
    expect(screen.getByText('Thay đồng hồ – mới')).toBeInTheDocument();
  });

  test('stops a Meter with a reason', async () => {
    seedRoom();
    seedMeter();
    const { user } = await mount(detail);

    await screen.findByRole('heading', { name: '101-D' });
    await user.click(
      screen.getByRole('button', { name: /Thêm thao tác|Khác/ }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Ngừng dùng đồng hồ' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.type(dialog.getByLabelText('Lý do'), 'Phòng ngừng cho thuê');
    await user.click(
      dialog.getByRole('button', { name: 'Ngừng dùng đồng hồ' }),
    );

    expect(await screen.findByText('Ngừng dùng')).toBeInTheDocument();
    expect(mockMeters[0]!.status).toBe('inactive');
  });

  test('a Cashier reads a Meter without changing it', async () => {
    seedRoom();
    seedMeter();
    await mount(detail, 'cashier');

    await screen.findByRole('heading', { name: '101-D' });
    expect(
      screen.queryByRole('button', { name: /Thêm thao tác|Khác/ }),
    ).not.toBeInTheDocument();
  });
});
