import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import { mount } from '@/app/__tests__/report-harness';
import { apiRoutes } from '@/lib/api-routes';
import { fixtureIds } from '@/testing/mocks/access-fixtures';
import { server } from '@/testing/mocks/server';
import { screen, waitFor } from '@/testing/test-utils';

const propertyId = fixtureIds.propertyA;

describe('dashboard', () => {
  test('shows the money figures and the overdue debt from the server', async () => {
    const { user } = await mount();

    const collected = await screen.findByRole('group', { name: 'Thực thu' });
    expect(await within(collected).findByText(/₫/)).toBeInTheDocument();
    expect(
      within(collected).queryByText(/so với kỳ trước/),
    ).not.toBeInTheDocument();
    expect(
      within(
        screen.getByRole('group', { name: 'Tiền cọc đang giữ' }),
      ).getByText(/khoản cọc/),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', {
        name: 'Doanh thu 6 tháng gần nhất',
      }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Nợ quá hạn' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'So với kỳ trước' }));
    expect(
      await within(collected).findByText(/so với kỳ trước|Kỳ trước chưa/),
    ).toBeInTheDocument();
  });

  test('the to-do list links money rows to their drilldown with the filters', async () => {
    await mount('/app?period=last-month');

    expect(
      await screen.findByRole('link', { name: /Nợ quá hạn trên 30 ngày/ }),
    ).toHaveAttribute('href', expect.stringContaining('bucket=over_30'));
    expect(
      screen.getByRole('link', { name: /khoản thu chưa phân bổ/ }),
    ).toHaveAttribute(
      'href',
      expect.stringMatching(
        /period=last-month.*kind=unallocated|kind=unallocated.*period=last-month/,
      ),
    );
  });

  test('shows the operational figures the server computed', async () => {
    await mount();

    const occupancy = await screen.findByRole('group', {
      name: 'Tỷ lệ lấp đầy',
    });
    expect(await within(occupancy).findByText('68,8%')).toBeInTheDocument();
    expect(
      within(occupancy).getByText('11 / 16 phòng đang cho thuê có người ở'),
    ).toBeInTheDocument();
    expect(
      await within(
        screen.getByRole('group', { name: 'Hợp đồng còn hiệu lực' }),
      ).findByText('11'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Tình trạng phòng' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /hợp đồng sắp hết hạn/ }),
    ).toHaveAttribute('href', expect.stringContaining('endingSoon=true'));
  });

  test('keeps the period in the URL and sends the Property selection', async () => {
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith(apiRoutes.reports.operationalSummary))
        bodies.push(await request.clone().json());
    });
    const { router, user } = await mount();
    await screen.findByRole('group', { name: 'Tỷ lệ lấp đầy' });

    await user.click(screen.getByRole('radio', { name: 'Tháng trước' }));

    await waitFor(() =>
      expect(router.state.location.search).toContain('period=last-month'),
    );
    expect(bodies[0]).toEqual({});
  });

  test('follows the Property picked in the header switcher', async () => {
    const bodies: unknown[] = [];
    server.events.on('request:start', async ({ request }) => {
      if (request.url.endsWith(apiRoutes.reports.operationalSummary))
        bodies.push(await request.clone().json());
    });
    await mount(`/app?propertyId=${propertyId}`);
    await screen.findByRole('group', { name: 'Tỷ lệ lấp đầy' });

    expect(bodies[0]).toEqual({ propertyIds: [propertyId] });
    expect(
      screen.queryByRole('button', { name: /^Nhà trọ:/ }),
    ).not.toBeInTheDocument();
  });

  test('a Cashier has no operational regions and no error banner', async () => {
    await mount('/app', 'cashier');

    await screen.findByRole('heading', { name: 'Tổng quan và báo cáo' });
    await waitFor(() =>
      expect(
        screen.queryByRole('group', { name: 'Tỷ lệ lấp đầy' }),
      ).not.toBeInTheDocument(),
    );
    expect(
      screen.queryByText('Không có quyền truy cập'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Việc cần làm' }),
    ).not.toBeInTheDocument();
  });

  test('a failed summary shows retry in the regions and dashes in the tiles', async () => {
    server.use(
      http.post(
        `*${apiRoutes.reports.operationalSummary}`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );
    await mount();

    expect(
      await screen.findAllByRole('button', { name: /thử lại/i }),
    ).not.toHaveLength(0);
    expect(
      within(screen.getByRole('group', { name: 'Tỷ lệ lấp đầy' })).getByText(
        '—',
      ),
    ).toBeInTheDocument();
  });
});
