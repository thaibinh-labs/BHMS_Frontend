# ADR-009 — Recharts for Dashboard Charts

**Status:** Accepted
**Date:** 2026-12-10

## Context

The Dashboard and report pages need three kinds of chart: grouped columns (revenue by month,
invoiced beside collected), one stacked horizontal bar (room status) and ranked horizontal
bars (overdue Debt by days). The page-pattern handbook said a dashboard "never invents a chart
library", so adding one needs its own decision. The chart colours must come from the design
tokens, a chart must have an accessible alternative, and the first screen must not pay for
code it does not paint yet.

## Decision

Add `recharts` v3 (3.11.3 at install; React 18 is in its peer range) and `react-is`, which it
needs as a peer.

| Option | Verdict |
| --- | --- |
| Recharts 3 | Chosen. SVG, so fills can read CSS variables. React components that fit the Radix and Tailwind style. `isAnimationActive="auto"` turns animation off for `prefers-reduced-motion`, and the accessibility layer is on by default. Bar, stacked bar, area and line cover every planned chart |
| visx | Low-level primitives: more code for the same charts, and no built-in animation |
| Chart.js with a React wrapper | Canvas cannot read CSS variables, so tokens would be copied into JavaScript; weaker accessibility |
| ECharts | Much larger, with features the dashboard does not use |
| Nivo, Tremor | Bring their own theme and layout system that fights `DESIGN.md` |

Rules that follow from the choice:

- Only `apps/src/components/charts` imports `recharts`. Features use the wrappers
  (`ChartFrame`, `RevenueBars`, `StackedStatusBar`, `RankedBars`), so the library can be
  replaced in one place. `architecture-boundaries.cjs` enforces this and
  `check-boundaries` covers it.
- The wrappers take plain props, never import `app` or `features`, and take colours from the
  `--chart-*` tokens (see [DESIGN](../DESIGN.md)).
- Consumers load the wrappers through `React.lazy` (`components/charts/lazy.tsx`), so the chart
  code is a separate chunk behind a skeleton of the final size. `recharts` and the packages
  only it needs are pinned to a `vendor-charts` chunk in `vite.config.ts`. The measured size
  is in [the chart foundation record](../evidence/dashboard-charts-foundation-verification.md).
- Every chart offers its data as a table ("Xem dạng bảng").

**No animation library.** Entry motion needs three things, and each already has a tool:
`tailwindcss-animate` (installed) for the section fade and rise, Recharts' own animation props
for the bars, and a small `useCountUp` hook (`requestAnimationFrame`) for numbers.

## Consequences

- One new runtime dependency with a transitive D3 subset, in its own chunk.
- jsdom has no layout, so tests stub `ResizeObserver` and check chart data through the table
  alternative; pixel geometry is reviewed in Storybook.
- Dark-mode charts stay out of scope until the app has a dark theme.
