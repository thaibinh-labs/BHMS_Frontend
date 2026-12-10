import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from 'recharts';

import { toChartNumber } from '@/lib/i18n/format';

import { ChartFrame, type ChartFrameProps } from './chart-frame';
import { ChartLegend } from './chart-legend';
import {
  axisTick,
  chartColor,
  chartMotion,
  missingValue,
  tokenColor,
  type ChartAnimation,
} from './chart-style';
import { ChartTooltip } from './chart-tooltip';

export type RevenuePoint = {
  key: string;
  /** The tick under the columns, e.g. `T11`. */
  label: string;
  /** Money as a digit string, never a number. */
  invoiced: string;
  collected: string;
};

export type RevenueBarsProps = Pick<
  ChartFrameProps,
  | 'title'
  | 'description'
  | 'status'
  | 'defaultView'
  | 'onRetry'
  | 'height'
  | 'className'
> & {
  /** Oldest first. The last point is the current period and is drawn at full strength. */
  data: readonly RevenuePoint[];
  labels: { period: string; invoiced: string; collected: string };
  /** `142,5 tr` for ticks. */
  formatCompact: (amount: string) => string;
  /** The full amount for the tooltip and the table. */
  formatExact: (amount: string) => string;
  /** Wait before the columns start, so they draw after the tiles. */
  animationDelay?: number;
  animate?: ChartAnimation;
};

const earlierPeriodOpacity = 0.55;

/** Two series as grouped columns per period: invoiced in grey beside collected in the accent. */
export const RevenueBars = ({
  data,
  labels,
  formatCompact,
  formatExact,
  animationDelay = 0,
  animate = 'auto',
  ...frame
}: RevenueBarsProps) => {
  const points = data.map((point) => ({
    ...point,
    invoicedValue: toChartNumber(point.invoiced),
    collectedValue: toChartNumber(point.collected),
  }));
  const latest = points.length - 1;

  const shape = (color: 1 | 2) =>
    function Column(props: BarShapeProps) {
      return (
        <Rectangle
          {...props}
          fill={chartColor(color)}
          fillOpacity={props.index === latest ? 1 : earlierPeriodOpacity}
        />
      );
    };

  return (
    <ChartFrame
      {...frame}
      table={{
        columns: [
          { header: labels.period },
          { header: labels.invoiced, numeric: true },
          { header: labels.collected, numeric: true },
        ],
        rows: data.map((point) => [
          point.label,
          formatExact(point.invoiced),
          formatExact(point.collected),
        ]),
      }}
      footer={
        <ChartLegend
          items={[
            { label: labels.invoiced, color: 2 },
            { label: labels.collected, color: 1 },
          ]}
        />
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} barGap={4} margin={{ top: 8, right: 8 }}>
          <CartesianGrid vertical={false} stroke={tokenColor('border')} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
          />
          <YAxis
            width={56}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            tickFormatter={(value: number) =>
              Number.isInteger(value) ? formatCompact(String(value)) : ''
            }
          />
          <Tooltip
            animationDuration={chartMotion.tooltip}
            cursor={{ fill: tokenColor('muted') }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as
                | (typeof points)[number]
                | undefined;
              if (!active || !point) return null;

              return (
                <ChartTooltip
                  title={point.label}
                  rows={[
                    {
                      label: labels.invoiced,
                      value: formatExact(point.invoiced) || missingValue,
                      color: 2,
                    },
                    {
                      label: labels.collected,
                      value: formatExact(point.collected) || missingValue,
                      color: 1,
                    },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="invoicedValue"
            name={labels.invoiced}
            radius={[2, 2, 0, 0]}
            shape={shape(2)}
            isAnimationActive={animate}
            animationBegin={animationDelay}
            animationDuration={chartMotion.columns}
            animationEasing="ease-out"
          />
          <Bar
            dataKey="collectedValue"
            name={labels.collected}
            radius={[2, 2, 0, 0]}
            shape={shape(1)}
            isAnimationActive={animate}
            animationBegin={animationDelay + chartMotion.columnStagger}
            animationDuration={chartMotion.columns}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
};
