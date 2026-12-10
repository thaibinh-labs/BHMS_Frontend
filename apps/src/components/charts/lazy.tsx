import { lazy, Suspense, type ComponentProps } from 'react';

import { ChartFrame } from './chart-frame';
import type { RankedBars } from './ranked-bars';
import type { RevenueBars } from './revenue-bars';
import type { StackedStatusBar } from './stacked-status-bar';

/**
 * The chart components load through these wrappers, so `recharts` stays in its own chunk and the
 * tiles around a chart paint first. Import charts from `@/components/charts`, never from the
 * component files: a direct import pulls the library into the importer's chunk. Until the chunk
 * arrives each wrapper shows the frame in its loading state, at the final height. Nothing needs
 * a bespoke fallback because `ChartFrame` owns the skeleton.
 */
const pending = (
  props: { title: string; description?: string; className?: string },
  height?: number,
) => (
  <ChartFrame
    {...props}
    status="loading"
    height={height}
    table={{ columns: [], rows: [] }}
  >
    {null}
  </ChartFrame>
);

const Revenue = lazy(() =>
  import('./revenue-bars').then((module) => ({ default: module.RevenueBars })),
);
const Status = lazy(() =>
  import('./stacked-status-bar').then((module) => ({
    default: module.StackedStatusBar,
  })),
);
const Ranked = lazy(() =>
  import('./ranked-bars').then((module) => ({ default: module.RankedBars })),
);

export const LazyRevenueBars = (props: ComponentProps<typeof RevenueBars>) => (
  <Suspense fallback={pending(props, props.height)}>
    <Revenue {...props} />
  </Suspense>
);

export const LazyStackedStatusBar = (
  props: ComponentProps<typeof StackedStatusBar>,
) => (
  <Suspense fallback={pending(props, 56)}>
    <Status {...props} />
  </Suspense>
);

export const LazyRankedBars = (props: ComponentProps<typeof RankedBars>) => (
  <Suspense fallback={pending(props, Math.max(props.data.length, 1) * 44)}>
    <Ranked {...props} />
  </Suspense>
);
