import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { dataRows, mount } from '@/app/__tests__/report-harness';
import { apiRoutes } from '@/lib/api-routes';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

describe('financial reports', () => {
  test('lists the collected payments of the period and narrows by method', async () => {
    const { router, user } = await mount('/app/reports/revenue');

    const table = await screen.findByRole('table', {
      name: 'Danh sách khoản thu',
    });
    const all = dataRows(table).length;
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
    expect(dataRows(table).length).toBeGreaterThan(0);
    expect(
      within(
        screen.getByRole('navigation', { name: 'Đường dẫn trang' }),
      ).getByRole('link', { name: 'Tổng quan và báo cáo' }),
    ).toHaveAttribute('href', '/app?period=last-month');
  });

  test('groups the rows by Property and opens each record in its own Property', async () => {
    await mount('/app/reports/debt');

    const table = await screen.findByRole('table', {
      name: 'Danh sách hóa đơn còn nợ',
    });
    // One title per Property, in place of a Property column.
    const titles = within(table).getAllByRole('rowheader');
    expect(titles.length).toBeGreaterThan(1);
    expect(
      within(table).queryByRole('columnheader', { name: 'Nhà trọ' }),
    ).not.toBeInTheDocument();

    const [first] = within(table).getAllByRole('link', { name: /^INV-/ });
    expect(first).toHaveAttribute(
      'href',
      expect.stringMatching(
        /^\/app\/invoices\/[\w-]+\?propertyId=[\w-]+&returnTo=%2Fapp%2Freports%2Fdebt/,
      ),
    );
  });

  test('shows no Property titles once one Property is chosen', async () => {
    await mount(
      '/app/reports/debt?propertyId=10000000-0000-4000-8000-000000000001',
    );

    const table = await screen.findByRole('table', {
      name: 'Danh sách hóa đơn còn nợ',
    });
    await waitFor(() => expect(dataRows(table).length).toBeGreaterThan(0));
    expect(within(table).queryAllByRole('rowheader')).toHaveLength(0);
  });

  test('has no search button and one debt status filter that applies at once', async () => {
    const { router, user } = await mount('/app/reports/debt');
    await screen.findByRole('table', { name: 'Danh sách hóa đơn còn nợ' });

    expect(
      screen.queryByRole('button', { name: 'Tìm kiếm' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Tình trạng nợ' }));
    await user.click(
      await screen.findByRole('option', { name: 'Quá hạn trên 30 ngày' }),
    );

    await waitFor(() =>
      expect(router.state.location.search).toContain('bucket=over_30'),
    );
    expect(router.state.location.search).not.toContain('overdueOnly');
  });

  test('names a room filter and clears it', async () => {
    const { router, user } = await mount(
      '/app/reports/debt?roomId=30000000-0000-4000-8000-000000000001',
    );

    const chip = await screen.findByRole('button', {
      name: 'Bỏ lọc theo phòng',
    });
    // The label names the room, not a raw placeholder.
    expect(chip).toHaveTextContent(/^Đang lọc: phòng [^{}]+$/);
    await user.click(chip);

    await waitFor(() =>
      expect(router.state.location.search).not.toContain('roomId'),
    );
  });

  test('lists the held deposits', async () => {
    await mount('/app/reports/deposits');

    expect(
      dataRows(await screen.findByRole('table', { name: 'Danh sách tiền cọc' }))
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
