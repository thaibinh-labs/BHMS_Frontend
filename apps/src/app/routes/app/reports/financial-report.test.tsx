import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mount } from '@/app/__tests__/report-harness';
import { apiRoutes } from '@/lib/api-routes';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

// Rows with data, not the header or the Property group titles.
const rows = (table: HTMLElement) =>
  within(table)
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('cell').length > 0);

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
      expect.stringMatching(/^\/app\/invoices\/[\w-]+\?propertyId=[\w-]+$/),
    );
  });

  test('shows no Property titles once one Property is chosen', async () => {
    await mount(
      '/app/reports/debt?propertyId=10000000-0000-4000-8000-000000000001',
    );

    const table = await screen.findByRole('table', {
      name: 'Danh sách hóa đơn còn nợ',
    });
    await waitFor(() => expect(rows(table).length).toBeGreaterThan(0));
    expect(within(table).queryAllByRole('rowheader')).toHaveLength(0);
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
