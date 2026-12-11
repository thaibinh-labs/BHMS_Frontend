import { within } from '@testing-library/react';

import { dataRows, mount } from '@/app/__tests__/report-harness';
import { reportDataset } from '@/testing/mocks/report-handlers';
import { screen, waitFor } from '@/testing/test-utils';

describe('operational reports', () => {
  test('lists the active contracts and narrows them to those ending soon', async () => {
    const { router, user } = await mount('/app/reports/contracts');

    const table = await screen.findByRole('table', {
      name: 'Danh sách hợp đồng',
    });
    const all = dataRows(table).length;
    expect(all).toBe(reportDataset.contracts.length);

    await user.click(screen.getByRole('combobox', { name: 'Hạn hợp đồng' }));
    await user.click(
      await screen.findByRole('option', { name: 'Chỉ hợp đồng sắp hết hạn' }),
    );

    await waitFor(() =>
      expect(router.state.location.search).toContain('endingSoon=true'),
    );
    await waitFor(() =>
      expect(
        dataRows(screen.getByRole('table', { name: 'Danh sách hợp đồng' }))
          .length,
      ).toBeLessThan(all),
    );
  });

  test('a link from the dashboard keeps its filters and the way back', async () => {
    const properties = '10000000-0000-4000-8000-000000000001';
    await mount(
      `/app/reports/rooms?properties=${properties}&period=last-month&status=occupied`,
    );

    const table = await screen.findByRole('table', { name: 'Danh sách phòng' });
    await waitFor(() =>
      expect(
        within(
          screen.getByRole('table', { name: 'Danh sách phòng' }),
        ).queryAllByText('Trống'),
      ).toHaveLength(0),
    );
    expect(within(table).getAllByText('Có người ở').length).toBeGreaterThan(0);
    expect(
      within(
        screen.getByRole('navigation', { name: 'Đường dẫn trang' }),
      ).getByRole('link', { name: 'Tổng quan và báo cáo' }),
    ).toHaveAttribute(
      'href',
      `/app?properties=${properties}&period=last-month`,
    );
  });

  test('an unknown report is a not-found state', async () => {
    await mount('/app/reports/revenue-x');

    expect(
      (await screen.findAllByText('Không tìm thấy báo cáo')).length,
    ).toBeGreaterThan(0);
  });

  test('a Cashier is told the report is not available to them', async () => {
    await mount('/app/reports/rooms', 'cashier');

    expect(
      await screen.findByText('Không có quyền truy cập'),
    ).toBeInTheDocument();
  });
});
