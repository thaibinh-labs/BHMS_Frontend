import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { AnimatedNumber } from '@/components/data-display/animated-number';
import { formatMoney, formatVndCompact } from '@/lib/i18n/format';

import type { ChartStatus } from './chart-frame';
import { RankedBars, type RankedBar } from './ranked-bars';
import { RevenueBars, type RevenuePoint } from './revenue-bars';
import { StackedStatusBar, type StatusSegment } from './stacked-status-bar';

const meta: Meta = {
  title: 'Charts/Dashboard charts',
  parameters: { layout: 'padded' },
};
export default meta;

type Story = StoryObj;

// Money is a digit string, as the API sends it. The last month is the current one.
const revenue: RevenuePoint[] = [
  {
    key: '2026-07',
    label: 'T7',
    invoiced: '118400000',
    collected: '112000000',
  },
  {
    key: '2026-08',
    label: 'T8',
    invoiced: '121000000',
    collected: '119500000',
  },
  {
    key: '2026-09',
    label: 'T9',
    invoiced: '124800000',
    collected: '101200000',
  },
  {
    key: '2026-10',
    label: 'T10',
    invoiced: '126300000',
    collected: '124900000',
  },
  {
    key: '2026-11',
    label: 'T11',
    invoiced: '131700000',
    collected: '128300000',
  },
  {
    key: '2026-12',
    label: 'T12',
    invoiced: '142500000',
    collected: '96400000',
  },
];

const status: StatusSegment[] = [
  { key: 'occupied', label: 'Có người ở', count: 31, color: 1 },
  { key: 'pending', label: 'Chờ vào ở', count: 4, color: 4 },
  { key: 'vacant', label: 'Trống', count: 7, color: 2 },
];

const debt: RankedBar[] = [
  { key: 'd1-7', label: 'Quá hạn 1–7 ngày', value: '18300000', color: 4 },
  { key: 'd8-30', label: 'Quá hạn 8–30 ngày', value: '9600000', color: 3 },
  { key: 'd30', label: 'Trên 30 ngày', value: '4200000', color: 1 },
];

const money = {
  formatCompact: (amount: string) => formatVndCompact(amount, 'vi'),
  formatExact: (amount: string) => formatMoney(amount, 'vi'),
};

const states: readonly ChartStatus[] = ['loading', 'empty', 'error'];

const Column = ({ children }: { children: React.ReactNode }) => (
  <div className="max-w-3xl space-y-6">{children}</div>
);

const RevenueExample = ({
  state = 'ready',
  defaultView,
}: {
  state?: ChartStatus;
  defaultView?: 'chart' | 'table';
}) => (
  <RevenueBars
    title="Doanh thu theo tháng"
    description="Đã lập hóa đơn và thực thu, 6 tháng gần nhất"
    status={state}
    defaultView={defaultView}
    onRetry={() => undefined}
    data={revenue}
    labels={{
      period: 'Tháng',
      invoiced: 'Đã lập hóa đơn',
      collected: 'Thực thu',
    }}
    {...money}
  />
);

const StatusExample = ({
  state = 'ready',
  defaultView,
}: {
  state?: ChartStatus;
  defaultView?: 'chart' | 'table';
}) => (
  <StackedStatusBar
    title="Tình trạng phòng"
    status={state}
    defaultView={defaultView}
    onRetry={() => undefined}
    segments={status}
    tableHeaders={{ status: 'Tình trạng', count: 'Số phòng' }}
    note="2 phòng ngưng cho thuê, không tính vào tỷ lệ lấp đầy."
  />
);

const DebtExample = ({
  state = 'ready',
  defaultView,
}: {
  state?: ChartStatus;
  defaultView?: 'chart' | 'table';
}) => (
  <RankedBars
    title="Nợ quá hạn"
    description="Số tiền còn phải thu theo số ngày quá hạn"
    status={state}
    defaultView={defaultView}
    onRetry={() => undefined}
    data={debt}
    tableHeaders={{ label: 'Quá hạn', value: 'Còn phải thu' }}
    {...money}
  />
);

export const RevenueReady: Story = {
  render: () => (
    <Column>
      <RevenueExample />
    </Column>
  ),
};
export const RevenueTable: Story = {
  render: () => (
    <Column>
      <RevenueExample defaultView="table" />
    </Column>
  ),
};
export const RevenueStates: Story = {
  render: () => (
    <Column>
      {states.map((state) => (
        <RevenueExample key={state} state={state} />
      ))}
    </Column>
  ),
};
export const RevenueLargeAmountNotDrawn: Story = {
  name: 'Revenue: amount beyond a safe integer',
  render: () => (
    <Column>
      <RevenueBars
        title="Doanh thu theo tháng"
        status="ready"
        data={[
          ...revenue.slice(0, 5),
          {
            key: '2026-12',
            label: 'T12',
            invoiced: '9007199254740993',
            collected: '96400000',
          },
        ]}
        labels={{
          period: 'Tháng',
          invoiced: 'Đã lập hóa đơn',
          collected: 'Thực thu',
        }}
        {...money}
      />
    </Column>
  ),
};

export const StatusReady: Story = {
  render: () => (
    <Column>
      <StatusExample />
    </Column>
  ),
};
export const StatusTable: Story = {
  render: () => (
    <Column>
      <StatusExample defaultView="table" />
    </Column>
  ),
};
export const StatusStates: Story = {
  render: () => (
    <Column>
      {states.map((state) => (
        <StatusExample key={state} state={state} />
      ))}
    </Column>
  ),
};

export const DebtReady: Story = {
  render: () => (
    <Column>
      <DebtExample />
    </Column>
  ),
};
export const DebtTable: Story = {
  render: () => (
    <Column>
      <DebtExample defaultView="table" />
    </Column>
  ),
};
export const DebtStates: Story = {
  render: () => (
    <Column>
      {states.map((state) => (
        <DebtExample key={state} state={state} />
      ))}
    </Column>
  ),
};

const CountUp = () => {
  const [value, setValue] = useState(142_500_000);

  return (
    <div className="space-y-3">
      <p className="text-section-title">
        <AnimatedNumber
          value={value}
          format={(amount) =>
            formatVndCompact(String(Math.round(amount)), 'vi')
          }
        />
      </p>
      <p className="text-metadata text-muted-foreground">
        Thực thu (đã trừ hoàn tiền)
      </p>
      <button
        type="button"
        className="rounded-control border px-3 py-2 text-body"
        onClick={() =>
          setValue((current) =>
            current === 142_500_000 ? 96_400_000 : 142_500_000,
          )
        }
      >
        Đổi kỳ
      </button>
    </div>
  );
};

export const AnimatedNumberCountUp: Story = {
  name: 'Animated number',
  render: () => <CountUp />,
};
