import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { ChartFrame, type ChartFrameProps } from './chart-frame';
import { ChartLegend } from './chart-legend';
import {
  chartColor,
  chartMotion,
  tokenColor,
  type ChartAnimation,
  type ChartColor,
} from './chart-style';
import { ChartTooltip } from './chart-tooltip';

export type StatusSegment = {
  key: string;
  label: string;
  /** A whole count, e.g. rooms. */
  count: number;
  color: ChartColor;
};

export type StackedStatusBarProps = Pick<
  ChartFrameProps,
  'title' | 'description' | 'status' | 'defaultView' | 'onRetry' | 'className'
> & {
  segments: readonly StatusSegment[];
  /** The table's two column headers: the status and its count. */
  tableHeaders: { status: string; count: string };
  /** A note after the legend, such as the rooms that are not for rent. */
  note?: string;
  formatCount?: (count: number) => string;
  animate?: ChartAnimation;
};

/** One horizontal bar split by status, with a legend that carries each label and count. */
export const StackedStatusBar = ({
  segments,
  tableHeaders,
  note,
  formatCount = String,
  animate = 'auto',
  ...frame
}: StackedStatusBarProps) => {
  const row = Object.fromEntries(
    segments.map((segment) => [segment.key, segment.count]),
  );
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);

  return (
    <ChartFrame
      {...frame}
      height={56}
      table={{
        columns: [
          { header: tableHeaders.status },
          { header: tableHeaders.count, numeric: true },
        ],
        rows: segments.map((segment) => [
          segment.label,
          formatCount(segment.count),
        ]),
      }}
      footer={
        <div className="space-y-1">
          <ChartLegend
            items={segments.map((segment) => ({
              label: segment.label,
              color: segment.color,
              value: formatCount(segment.count),
            }))}
          />
          {note && (
            <p className="text-metadata text-muted-foreground">{note}</p>
          )}
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={[row]}
          layout="vertical"
          margin={{ top: 4, right: 0, bottom: 4, left: 0 }}
        >
          <XAxis type="number" hide domain={[0, total]} />
          <YAxis type="category" hide dataKey={() => ''} />
          <Tooltip
            animationDuration={chartMotion.tooltip}
            cursor={false}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <ChartTooltip
                  rows={segments.map((segment) => ({
                    label: segment.label,
                    value: formatCount(segment.count),
                    color: segment.color,
                  }))}
                />
              ) : null
            }
          />
          {segments.map((segment) => (
            <Bar
              key={segment.key}
              dataKey={segment.key}
              name={segment.label}
              stackId="status"
              fill={chartColor(segment.color)}
              stroke={tokenColor('card')}
              strokeWidth={2}
              isAnimationActive={animate}
              animationDuration={chartMotion.bars}
              animationEasing="ease-out"
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
};
