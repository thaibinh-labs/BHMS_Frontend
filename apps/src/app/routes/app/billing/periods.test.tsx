import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import {
  P,
  mount,
  seedElectricity,
  seedMeter,
  seedPeriod,
  seedRoom,
  thisMonth,
} from '@/app/__tests__/billing-harness';
import { mockPeriods } from '@/testing/mocks/billing-handlers';
import { server } from '@/testing/mocks/server';
import { clearDay, screen } from '@/testing/test-utils';

const periods = `/app/billing?propertyId=${P}`;

const label = (month: string) => {
  const [year, number] = month.split('-');

  return `${number}/${year}`;
};

describe('billing periods', () => {
  test('a new Property walks through the setup steps and opens its first period', async () => {
    seedElectricity();
    const { user, router } = await mount(periods);

    expect(await screen.findByText('Chưa có kỳ chốt điện nước')).toBeVisible();
    // Services exist, Meters do not yet.
    expect(await screen.findByText('Đã có')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Lắp đồng hồ điện, nước cho các phòng tính theo chỉ số.',
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mở kỳ đầu tiên' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Mở kỳ' }));

    expect(
      await screen.findByRole('heading', {
        name: `Kỳ ${label(thisMonth())}`,
      }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(
      `/app/billing/periods/${mockPeriods[0]!.id}`,
    );
    expect(mockPeriods[0]!.startDate).toBe(`${thisMonth()}-01`);
  });

  test('the first period asks for its start date before sending anything', async () => {
    const writes = vi.fn();
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST' && request.url.endsWith('/billing-periods'))
        writes();
    });
    seedElectricity();
    const { user } = await mount(periods);

    await user.click(
      await screen.findByRole('button', { name: 'Mở kỳ đầu tiên' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await clearDay(user, 'Ngày bắt đầu tính tiền');
    await user.click(dialog.getByRole('button', { name: 'Mở kỳ' }));

    expect(await dialog.findByText('Chọn một ngày.')).toBeInTheDocument();
    expect(writes).not.toHaveBeenCalled();
    expect(mockPeriods).toHaveLength(0);
  });

  test('an unanswered open is told once, with the date locked until it is checked again', async () => {
    server.use(
      http.post(`*/api/v1/properties/${P}/billing-periods`, () =>
        HttpResponse.error(),
      ),
    );
    seedElectricity();
    const { user } = await mount(periods);

    await user.click(
      await screen.findByRole('button', { name: 'Mở kỳ đầu tiên' }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Mở kỳ' }));

    expect(await dialog.findByText('Chưa rõ kết quả')).toBeInTheDocument();
    expect(dialog.queryByText('Chưa mở được kỳ')).not.toBeInTheDocument();
    expect(
      dialog.getByRole('group', { name: 'Ngày bắt đầu tính tiền' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      dialog.getByRole('button', { name: 'Kiểm tra lại' }),
    ).toBeInTheDocument();
  });

  test('opens the next month once it has started, and shows the work left', async () => {
    seedRoom();
    seedMeter();
    seedPeriod(-1);
    const { user } = await mount(periods);

    expect(await screen.findByText('Còn thiếu 1 chỉ số')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ghi chỉ số' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: `Mở kỳ ${label(thisMonth())}` }),
    );
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Mở kỳ' }));

    await screen.findByRole('heading', { name: `Kỳ ${label(thisMonth())}` });
    expect(mockPeriods.map((period) => period.code)).toEqual([
      mockPeriods[0]!.code,
      thisMonth(),
    ]);
  });

  test('the next period cannot open before its first day', async () => {
    seedPeriod(0);
    await mount(periods);

    await screen.findByRole('table', { name: 'Danh sách kỳ chốt điện nước' });
    expect(
      screen.getByRole('button', { name: /^Mở kỳ / }),
    ).toHaveAccessibleDescription(/Mở được từ/);
  });

  test('a Cashier reads the periods without opening one', async () => {
    seedPeriod(-1);
    await mount(periods, 'cashier');

    await screen.findByRole('table', { name: 'Danh sách kỳ chốt điện nước' });
    expect(
      screen.queryByRole('button', { name: /^Mở kỳ/ }),
    ).not.toBeInTheDocument();
  });
});
