import {
  Bar,
  BarChart,
  LabelList,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts';

import { toChartNumber } from '@/lib/i18n/format';

import { ChartFrame, type ChartFrameProps } from './chart-frame';
import {
  axisTick,
  chartColor,
  chartMotion,
  tokenColor,
  type ChartAnimation,
  type ChartColor,
} from './chart-style';
import { ChartTooltip } from './chart-tooltip';

export type RankedBar = {
  key: string;
  label: string;
  /** Money as a digit string, never a number. */
  value: string;
  color: ChartColor;
};

export type RankedBarsProps = Pick<
  ChartFrameProps,
  'title' | 'description' | 'status' | 'defaultView' | 'onRetry' | 'className'
> & {
  /** In display order, top first. */
  data: readonly RankedBar[];
  /** The table's two column headers: the row and its value. */
  tableHeaders: { label: string; value: string };
  /** `12,4 tr` at the end of a bar. */
  formatCompact: (amount: string) => string;
  /** The full amount for the tooltip and the table. */
  formatExact: (amount: string) => string;
  animate?: ChartAnimation;
};

const rowHeight = 44;

/** Horizontal bars with the value at the end of each, so ranks read without an axis. */
export const RankedBars = ({
  data,
  tableHeaders,
  formatCompact,
  formatExact,
  animate = 'auto',
  ...frame
}: RankedBarsProps) => {
  const points = data.map((item) => ({
    ...item,
    amount: toChartNumber(item.value),
  }));

  return (
    <ChartFrame
      {...frame}
      height={Math.max(points.length, 1) * rowHeight}
      table={{
        columns: [
          { header: tableHeaders.label },
          { header: tableHeaders.value, numeric: true },
        ],
        rows: data.map((item) => [item.label, formatExact(item.value)]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          layout="vertical"
          barCategoryGap={8}
          margin={{ top: 0, right: 72, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis
            type="category"
            dataKey="label"
            width={140}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <Tooltip
            animationDuration={chartMotion.tooltip}
            cursor={{ fill: tokenColor('muted') }}
            content={({ active, payload }) => {
              const item = payload?.[0]?.payload as
                | (typeof points)[number]
                | undefined;
              if (!active || !item) return null;

              return (
                <ChartTooltip
                  rows={[
                    {
                      label: item.label,
                      value: formatExact(item.value),
                      color: item.color,
                    },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="amount"
            radius={[0, 2, 2, 0]}
            shape={(props: BarShapeProps) => (
              <Rectangle
                {...props}
                fill={chartColor(points[props.index]?.color ?? 1)}
              />
            )}
            isAnimationActive={animate}
            animationDuration={chartMotion.bars}
            animationEasing="ease-out"
          >
            <LabelList
              dataKey="value"
              position="right"
              className="fill-foreground text-metadata font-medium"
              formatter={(value: unknown) => formatCompact(String(value))}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
};
