# Dashboard chart foundation — verification record

- Execution date: 2026-12-10, Asia/Saigon (UTC+07:00).
- Scope: `recharts`, chart tokens, `components/charts`, `useCountUp`, `AnimatedNumber`,
  `formatVndCompact`, the import boundary and the Storybook stories. Plan:
  [Dashboard and reports](../implementation/plans/dashboard-reports-plan.md), foundation
  checkpoint. Decision: [ADR-009](../architecture/adr-009-recharts-for-dashboard-charts.md).
- Runtime: Node `v24.16.0`, Yarn `1.22.22`, `recharts` `3.11.3`, `react-is` `18.3.1`. Local runs
  only; no backend, no live and no Playwright runs.

## 1. Dependency

`yarn info recharts peerDependencies` lists `react ^16.8 || ^17 || ^18 || ^19`, `react-dom` the
same, `react-is` the same and `@types/react *`, so React 18 is supported. `react-is` is added as
the peer it asks for, at `^18` to match React.

## 2. Chart chunk size (production build)

Nothing imports the charts yet, so the build tree-shakes them away. The size was measured with
a temporary module that imported the three lazy wrappers from `@/components/charts`, built with
`yarn build`, and then removed. The probe is not in the repository.

| Chunk | Raw | Gzip |
| --- | --- | --- |
| `vendor-charts` (`recharts`, D3 subset, Redux Toolkit pieces) | 431.42 kB | 124.55 kB |
| Chart wrappers (`revenue-bars`, `ranked-bars`; the status bar is merged into one of them) | 6.09 kB | 2.61 kB |
| **Total behind `React.lazy`** | **437.51 kB** | **127.16 kB** |

- The entry chunk (`index-*.js`) is 205.16 kB raw and 68.95 kB gzip with the probe, and
  contains no `recharts` code: the charts do not enter it. No build without the probe was
  measured for comparison.
- The entry chunk names `vendor-charts` only in Vite's dynamic-import dependency map; `index.html`
  does not preload it.
- The budget is an open decision of the plan (section 9) and is set from these numbers by the
  owner. 125 kB gzip is large next to the 69 kB entry; it loads only on a page that draws a chart.

## 3. Checks run

| Check | Result |
| --- | --- |
| `yarn check-types` | Pass |
| `yarn lint` | Pass, 0 warnings |
| `yarn format:check` | Not run in full; Prettier `--check` on `src`, the root config files and `scripts` passed |
| `yarn check-boundaries` | Pass, 63 tests. Five new probes: `recharts` is refused from a feature, from shared display code and from `app` (including a subpath), and allowed from `components/charts`; `@/components/charts` is allowed from a feature |
| `yarn vitest run` on `components/charts`, `lib/use-count-up`, `lib/i18n` | Pass, 55 tests in 6 files (see section 4) |
| `yarn build`, `yarn check-production` | Pass; 141 artifact files |

## 4. Unit and component tests

- `useCountUp`: 700 ms from 0 on the first value with easing; 400 ms from the value on screen on
  a change; the first value still takes 700 ms after a StrictMode remount; the final value at once
  for `prefers-reduced-motion: reduce` and for `enabled: false`; the frame is cancelled on unmount.
  Fake timers only; no sleeps.
- `AnimatedNumber`: the final value is in an `sr-only` element and the counting is `aria-hidden`.
- `formatVndCompact`: `142,5 tr`, `1,2 tỷ`, `850 k`, zero, negatives, half-up rounding, promotion
  to the next unit (`999.950` is `1 tr`), a value beyond a safe integer, and a non-digit string
  is refused. `toChartNumber` returns `null` beyond a safe integer and for non-digit input.
- `ChartFrame`: loading, empty and error (with retry) states; the table toggle and its
  `aria-pressed` state. Each chart's table lists exactly the chart data, with an amount past a
  safe integer shown in full.

## 5. Not run

- Reduced motion in a browser. `useCountUp` is covered by the tests above. The Recharts side
  relies on its own `isAnimationActive="auto"` (it reads the media query through
  `usePrefersReducedMotion`); no browser run with the preference on was made.
- Axe and keyboard checks, responsive widths and chart pixel geometry: reviewed by eye in
  Storybook at one width (revenue columns, status bar and ranked bars rendered with the tokens;
  loading, empty and error states and the table view), not asserted. The Playwright Storybook
  suite was not run.
