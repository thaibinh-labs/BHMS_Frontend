import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ChartFrame } from './chart-frame';
import { RankedBars } from './ranked-bars';
import { RevenueBars } from './revenue-bars';
import { StackedStatusBar } from './stacked-status-bar';

const exact = (amount: string) => `${amount} ₫`;
const compact = (amount: string) => `${amount} đ`;

const revenue = [
  {
    key: '2026-11',
    label: 'T11',
    invoiced: '131700000',
    collected: '128300000',
  },
  {
    key: '2026-12',
    label: 'T12',
    invoiced: '9007199254740993',
    collected: '96400000',
  },
];

describe('ChartFrame', () => {
  const table = {
    columns: [{ header: 'Tháng' }, { header: 'Thực thu', numeric: true }],
    rows: [['T12', '96 triệu']],
  };

  test('shows the plot, then the same data as a table, and back', async () => {
    const user = userEvent.setup();
    render(
      <ChartFrame title="Doanh thu" table={table}>
        <p>plot</p>
      </ChartFrame>,
    );
    expect(screen.getByText('plot')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Xem dạng bảng' }));
    expect(screen.queryByText('plot')).not.toBeInTheDocument();
    const grid = screen.getByRole('table', { name: 'Doanh thu' });
    expect(within(grid).getByRole('cell', { name: 'T12' })).toBeVisible();
    expect(within(grid).getByRole('cell', { name: '96 triệu' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Xem dạng biểu đồ' }));
    expect(screen.getByText('plot')).toBeVisible();
  });

  test('says which view is on, for assistive technology', async () => {
    const user = userEvent.setup();
    render(
      <ChartFrame title="Doanh thu" table={table}>
        <p>plot</p>
      </ChartFrame>,
    );
    expect(
      screen.getByRole('button', { name: 'Xem dạng bảng' }),
    ).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Xem dạng bảng' }));
    expect(
      screen.getByRole('button', { name: 'Xem dạng biểu đồ' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('loading shows a status and no toggle or plot', () => {
    render(
      <ChartFrame title="Doanh thu" table={table} status="loading">
        <p>plot</p>
      </ChartFrame>,
    );
    expect(
      screen.getByRole('status', { name: 'Đang tải dữ liệu…' }),
    ).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('plot')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('empty says there is no data and offers no toggle', () => {
    render(
      <ChartFrame title="Doanh thu" table={table} status="empty">
        <p>plot</p>
      </ChartFrame>,
    );
    expect(screen.getByText('Chưa có dữ liệu')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  test('error offers retry', async () => {
    const user = userEvent.setup();
    const retry = vi.fn();
    render(
      <ChartFrame
        title="Doanh thu"
        table={table}
        status="error"
        onRetry={retry}
      >
        <p>plot</p>
      </ChartFrame>,
    );
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));

    expect(retry).toHaveBeenCalledOnce();
  });
});

describe('chart tables equal the chart data', () => {
  test('revenue lists every period with the exact amounts, even past a safe integer', () => {
    render(
      <RevenueBars
        title="Doanh thu"
        defaultView="table"
        data={revenue}
        labels={{
          period: 'Tháng',
          invoiced: 'Đã lập hóa đơn',
          collected: 'Thực thu',
        }}
        formatCompact={compact}
        formatExact={exact}
      />,
    );
    const rows = screen.getAllByRole('row').slice(1);

    expect(rows).toHaveLength(2);
    expect(
      within(rows[0])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['T11', '131700000 ₫', '128300000 ₫']);
    expect(
      within(rows[1])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['T12', '9007199254740993 ₫', '96400000 ₫']);
  });

  test('room status lists each status with its count', () => {
    render(
      <StackedStatusBar
        title="Tình trạng phòng"
        defaultView="table"
        segments={[
          { key: 'occupied', label: 'Có người ở', count: 31, color: 1 },
          { key: 'vacant', label: 'Trống', count: 0, color: 2 },
        ]}
        tableHeaders={{ status: 'Tình trạng', count: 'Số phòng' }}
      />,
    );

    expect(screen.getByRole('cell', { name: 'Có người ở' })).toBeVisible();
    expect(screen.getByRole('cell', { name: '31' })).toBeVisible();
    expect(screen.getByRole('cell', { name: '0' })).toBeVisible();
  });

  test('ranked bars list each row with the full amount', () => {
    render(
      <RankedBars
        title="Nợ quá hạn"
        defaultView="table"
        data={[
          { key: 'a', label: '1–7 ngày', value: '18300000', color: 4 },
          { key: 'b', label: 'Trên 30 ngày', value: '4200000', color: 1 },
        ]}
        tableHeaders={{ label: 'Quá hạn', value: 'Còn phải thu' }}
        formatCompact={compact}
        formatExact={exact}
      />,
    );

    expect(screen.getByRole('cell', { name: '18300000 ₫' })).toBeVisible();
    expect(screen.getByRole('cell', { name: '4200000 ₫' })).toBeVisible();
  });

  test('the chart view carries a legend with every series label', () => {
    // jsdom has no layout, so Recharts warns that the plot has no size.
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <RevenueBars
        title="Doanh thu"
        data={revenue}
        labels={{
          period: 'Tháng',
          invoiced: 'Đã lập hóa đơn',
          collected: 'Thực thu',
        }}
        formatCompact={compact}
        formatExact={exact}
      />,
    );

    expect(screen.getByText('Đã lập hóa đơn')).toBeVisible();
    expect(screen.getByText('Thực thu')).toBeVisible();
  });
});
