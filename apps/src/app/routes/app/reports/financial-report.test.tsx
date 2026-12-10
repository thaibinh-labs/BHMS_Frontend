import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mount } from '@/app/__tests__/report-harness';
import { apiRoutes } from '@/lib/api-routes';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

const rows = (table: HTMLElement) => within(table).getAllByRole('row').slice(1);

describe('financial reports', () => {
  test('lists the collected payments of the period and narrows by method', async () => {
    const { router, user } = await mount('/app/reports/revenue');

    const table = await screen.findByRole('table', {
      name: 'Danh sách khoản thu',
    });
    const all = rows(table).length;
    expect(all).toBeGreaterThan(0);
    expect(within(table).getAllByText('Đã thu').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('combobox', { name: 'Hình thức' }));
    await user.click(await screen.findByRole('option', { name: 'Tiền mặt' }));

    await waitFor(() =>
      expect(router.state.location.search).toContain('method=cash'),
    );
  });

  test('a debt link from the dashboard keeps the overdue group and the way back', async () => {
    await mount('/app/reports/debt?bucket=over_30&period=last-month');

    const table = await screen.findByRole('table', {
      name: 'Danh sách hóa đơn còn nợ',
    });
    await waitFor(() =>
      expect(
        within(
          screen.getByRole('table', { name: 'Danh sách hóa đơn còn nợ' }),
        ).queryAllByText('Chưa đến hạn'),
      ).toHaveLength(0),
    );
    expect(rows(table).length).toBeGreaterThan(0);
    expect(
      within(
        screen.getByRole('navigation', { name: 'Đường dẫn trang' }),
      ).getByRole('link', { name: 'Tổng quan và báo cáo' }),
    ).toHaveAttribute('href', '/app?period=last-month');
  });

  test('lists the held deposits', async () => {
    await mount('/app/reports/deposits');

    expect(
      rows(await screen.findByRole('table', { name: 'Danh sách tiền cọc' }))
        .length,
    ).toBeGreaterThan(0);
  });

  test('offers a refresh when the records changed after the summary', async () => {
    server.use(
      http.post(`*${apiRoutes.reports.financialDeposits}`, () =>
        HttpResponse.json({
          generatedAt: new Date().toISOString(),
          propertyIds: [],
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          outOfDate: true,
        }),
      ),
    );
    await mount('/app/reports/deposits');

    expect(
      await screen.findByText('Số liệu đã thay đổi kể từ khi tổng hợp.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Làm mới' })).toBeVisible();
  });
});
