# Dashboard and reports: implementation plan

| Metadata | Value |
| --- | --- |
| Type | plan |
| Status | complete for the frontend (mock and local runs); live backend run pending |
| Owner | Binh Vo |
| Authority | [New module standard](../architecture/new-module.md), [module boundaries](../architecture/module-boundaries.md), [page-pattern handbook](../ui/page-pattern-handbook.md) (`dashboard` pattern), [DESIGN](../DESIGN.md); backend [Stage 7 plan](../../../BHMS_Backend/docs/implementation/plans/stage-7-implementation-plan.md); MG-07 with section 4.1, DEC-096 (views, Accepted 2026-12-10), DEC-097 (Stage 7 authorized 2026-12-10) |
| Last reviewed | 2026-12-10 (built; see [verification record](../../evidence/dashboard-reports-verification.md)) |

The Dashboard is the first page after sign-in. This plan built it, the report drilldown pages and
the global search. The browser never computes a total, a rate or a bucket: it shows what the backend
returns, as the invoice module does.

## 1. Scope

In:

- A dashboard that answers four questions for the owner, in this order: what needs me today, how
  much money came in, who owes me, how full is the house.
- Charts: revenue by month (invoiced beside collected), room status, overdue Debt by days.
- Drilldown report pages for the six reports, keeping the filter context and a way back.
- Global search in the shell header.
- Entry motion: numbers count up and charts draw when the page opens.

Out: exports, printing, scheduled delivery, custom dashboards, forecasts, profit, occupancy
history and any metric without a source in the six reports (the amendment lists them).

## 2. Problems to solve

| # | Problem | Decision |
| --- | --- | --- |
| P1 | Chart library. The handbook says dashboard contracts "never invent a chart library", so the choice needs its own decision | Add ADR-009 and `recharts` v3. Section 3 gives the reasons and the alternatives |
| P2 | One slow or failed request must not blank the page | One query per region (operational summary, financial summary, revenue series, Debt breakdown), each with its own skeleton, error and retry. A Cashier gets `403` on the operational summary; that region is not rendered, with no error banner |
| P3 | Zero, unavailable, unauthorized and error look alike | A tile shows `0` for a real zero, a dash with "Chưa có dữ liệu" when the request failed, and nothing when the capability is missing (`NFR-USE-003`, `10.3`) |
| P4 | Filters must survive refresh, drilldown and Back | Property selection, period and compare live in the URL through `useUrlFilters`; drilldown links carry them (`NFR-USE-002`) |
| P5 | Money arrives as digit strings | Schemas parse with `lossless: true`. Chart geometry uses `Number(value)` after an `isSafeInteger` guard; labels, tooltips and tables format the original string. Exact values appear in the tooltip and the drilldown (`NFR-USE-004`) |
| P6 | Large Vietnamese amounts do not fit a tile | `formatVndCompact` in `lib/i18n/format.ts`: `142,5 tr`, `1,2 tỷ`, full value in the tooltip and `aria-label` |
| P7 | Colour carries meaning, and colour is not enough | Chart colours are tokens (`--chart-1` …) from the Ocean scale, set in `DESIGN.md`; no hex in components. Every series also has a label or pattern, and each chart has a "Xem dạng bảng" toggle (handbook: accessible alternative to a meaningful chart) |
| P8 | Charts add weight to the first screen | The chart components load as one lazy chunk behind `React.lazy` and a skeleton of the final size, so tiles paint first. The chunk's gzip size is measured and recorded in the evidence file; the budget is set with the owner after the first measurement |
| P9 | Animation must not slow or confuse | Section 5 sets durations, plays the entry sequence once per visit, never gates interaction, never replays on refetch, and turns off for reduced motion |
| P10 | Small screens | Section 4.2: actions before analysis on a phone, no page-level horizontal scroll, tables scroll inside a labelled region |
| P11 | Labels must read naturally to a Vietnamese landlord | Section 6 fixes the glossary in both locale files; no accounting jargon |
| P12 | Drilldown targets | One `reports/:report` page per report using `DataTable` and the report search endpoints, because the existing lists are per Property. Each tile and bar links there with its filter |
| P13 | jsdom has no layout, and Recharts measures its container | A shared test setup stubs `ResizeObserver`; chart behaviour is tested through the table alternative and Storybook, not pixel geometry |

## 3. Chart library

| Option | Verdict |
| --- | --- |
| **Recharts 3** | **Chosen.** SVG, so fills read CSS variables and tokens. React components that fit the project's Radix and Tailwind style. `isAnimationActive` defaults to `auto`, which turns animation off for reduced motion, and `accessibilityLayer` is on by default (both from the Recharts 3 documentation). Bar, stacked bar, area and line cover every chart here. Verify its React 18 peer range at install |
| visx | Low-level primitives: more code for the same charts, and no built-in animation |
| Chart.js with a React wrapper | Canvas cannot read CSS variables, so tokens are copied into JavaScript; weaker accessibility |
| ECharts | Much larger; features this dashboard does not use |
| Nivo, Tremor | Bring their own theme and layout system that fights `DESIGN.md` |

Charts sit behind our own wrappers in `components/charts/` (`ChartFrame`, `RevenueBars`,
`StackedStatusBar`, `RankedBars`), so a feature never imports `recharts` and the library can be
replaced in one place. Cross-feature rule: only `components/charts` imports it, and
`check-boundaries` gets that rule.

**No animation library.** Entry motion needs three things, all small:

| Need | Tool |
| --- | --- |
| Section fade and rise, staggered | `tailwindcss-animate` (already installed) with a delay per section |
| Charts draw | Recharts' own `animationDuration`, `animationBegin` and `animationEasing` |
| Numbers count up | A 30-line `useCountUp` hook (`requestAnimationFrame`, `Intl` formatting) |

## 4. Design

Reference patterns: the KPI row with a delta against the previous period where one exists (payment and commerce
dashboards), question-based groups and a to-do list ahead of charts (page handbook), one accent
colour with grey for context, and charts limited to forms that read at a glance. No pie charts, no
dual axes, no 3-D, no more than one accent series per chart.

### 4.1. Desktop layout (12 columns, `fluid` width)

```text
[ Nhà trọ: Tất cả (3) ▾ ] [ Tháng này | Tháng trước | 3 tháng | Tùy chọn ] [ So sánh ☑ ]   Cập nhật 09:12 ⟳
[ Tỷ lệ lấp đầy ][ Thực thu ][ Còn phải thu ][ Hợp đồng còn hiệu lực ][ Tiền cọc đang giữ ]   5 tiles
[ Doanh thu theo tháng (cột)            8 cols ][ Tình trạng phòng (thanh xếp chồng)  4 cols ]
[ Nợ quá hạn (thanh ngang)              6 cols ][ Việc cần làm (danh sách)            6 cols ]
```

| Region | Content | Form and why |
| --- | --- | --- |
| Tiles | Value and one line of context; only `Thực thu` carries a delta against the previous period (▲ green, ▼ red), because Debt, Rooms and Deposits are current snapshots with no earlier value. Built on `SummaryCard` | One number each; the delta answers "better or worse?" |
| Doanh thu theo tháng | 6 months, `Đã lập hóa đơn` (grey) beside `Thực thu` (accent); current month at full strength, earlier months lighter | Column chart: compares magnitudes over time. The gap between the bars is the unpaid part. No percentage until the spec decision |
| Tình trạng phòng | One stacked horizontal bar: có người ở, chờ vào ở, trống; ngưng cho thuê as a note | Part of a whole in one row, legend with counts, instead of a pie |
| Nợ quá hạn | Three bars: quá hạn 1–7, 8–30, trên 30 ngày, darker with age; value at the end of each bar | Ranked magnitudes; the oldest debt reads as the heaviest |
| Việc cần làm | Contracts ending in 30 days, Invoices over 30 days overdue, top Room by Debt, unallocated Payments | Each row is a link to its drilldown. This is the action surface |

Operational tiles and charts (lấp đầy, hợp đồng, tình trạng phòng) are hidden for a Cashier; the
grid reflows with no empty holes.

### 4.2. Responsive order

| Width | Layout |
| --- | --- |
| ≥ 1280 | As above |
| 768–1279 | Tiles 3 + 2; revenue full width; room status and Nợ quá hạn side by side; Việc cần làm full width |
| < 768 | Tiles 2 per row, then **Việc cần làm**, then the charts, one per row |

### 4.3. Tile and chart states

`loading` skeleton of final size, `ready`, `zero` (a real 0, with the freshness time), `error` with
Retry, `forbidden` (region absent). A background refetch keeps the old numbers and shows a small
spinner next to the freshness time; nothing flashes.

## 5. Motion

Animation explains where the numbers came from; it never delays reading them. Text is in the DOM at
its final value from the first frame, and assistive technology reads that value, not the counting.

| Element | Effect | Timing |
| --- | --- | --- |
| Sections | Fade and rise 8 px, staggered in reading order | 240 ms, 60 ms apart, at most 6 steps |
| Tile numbers | Count up from `0` to the value on the first load; from the previous value on a period change | 700 ms ease-out on first load, 400 ms on change |
| Revenue bars | Grow from the baseline | 600 ms, 40 ms apart, starting after the tiles |
| Room and Debt bars | Grow along their axis | 500 ms |
| Delta arrows, row links | Fade in last | 160 ms |
| Hover on a bar or tile | Tooltip and a slightly stronger fill | 120 ms |

Rules: the whole entry sequence is at most 1.2 s; it plays once per visit to the page, not on
refetch, refresh or a filter change (those only transition values); nothing animates while a
skeleton shows; `prefers-reduced-motion: reduce` turns everything off and shows final values
(Recharts `auto`, `motion-reduce:` utilities and a `matchMedia` check in `useCountUp`).

## 6. Labels (Vietnamese, with an English locale file)

| Vietnamese | English |
| --- | --- |
| Tỷ lệ lấp đầy | Occupancy rate |
| Thực thu (đã trừ hoàn tiền) | Collected (net of refunds) |
| Còn phải thu | Outstanding |
| Nợ quá hạn | Overdue debt |
| Hợp đồng còn hiệu lực | Active contracts |
| Tiền cọc đang giữ | Held deposits |
| Đã lập hóa đơn | Invoiced |
| Việc cần làm | To do |

Each derived value has a one-line tooltip with its formula (`10.3`), for example the occupancy rate:
"Phòng có người ở chia cho phòng đang cho thuê, không tính phòng ngưng cho thuê".

## 7. Checkpoints

| Order | Checkpoint | Scope | Done when | Status |
| --- | --- | --- | --- | --- |
| F1 | Foundation | ADR-009, `recharts`, chart tokens in `DESIGN.md`, `components/charts`, `useCountUp`, `formatVndCompact`, test setup, Storybook stories with mock data | Stories render every state; reduced motion verified; boundary rule added. Needs no backend | Done |
| F2 | Data layer | Routes, `ContractModule`, Zod schemas, adapters, keys and refresh policies, OpenAPI contract test, MSW handlers | Contract test lists every report operation; parsing rejects a malformed payload | Done, operational and financial |
| F3 | Page shell and filters | Dashboard page, header filters in the URL, freshness and refresh, region frames and states, capability-based regions | Cashier sees financial regions only; filters survive reload and Back | Done |
| F4 | Tiles and charts | Operational and financial regions with the motion of section 5 | Matches the layout; numbers equal the mock payloads exactly | Done, operational and financial |
| F5 | Drilldown | `reports/:report` pages, links from tiles, bars and the to-do list, breadcrumb back with the context, out-of-date refresh prompt | Totals on the page equal the tile that opened it | Done, operational and financial |
| F6 | Global search | Header search, grouped results, masked fields, states | `AC-MG07-006` against the mock and then the backend | Done against the mock; not run against the backend |
| F7 | Verification | Playwright with axe, reduced-motion run, keyboard path, responsive checks at three widths, chunk size recorded | Evidence file written; no serious a11y violation | Done; no live backend run |

F1 can start now with mock data. F2 starts when backend checkpoint 2 is done, F4's financial part
when backend checkpoint 3 is.

## 8. Tests

- **Unit:** `useCountUp` with fake timers (final value, previous-to-next tween, reduced motion
  returns the final value at once), `formatVndCompact` boundaries, the safe-integer guard, URL filter
  parsing and defaults.
- **Component:** each region in each state; Cashier and Manager capability matrices; the table
  alternative equals the chart data; links carry the filter context.
- **Adapter:** schema rejects non-digit money and missing `generatedAt`.
- **E2E (mock backend, then live):** open the page and see the final numbers; keyboard reaches every
  tile and link; axe scan; emulated reduced motion shows no transition.
- **Not tested here:** chart pixel geometry. It is reviewed in Storybook.

## 9. Open decisions

| # | Question | Default |
| --- | --- | --- |
| 1 | Approve `recharts` and ADR-009 | Yes |
| 2 | Chunk-size budget for the charts | Set after F1 measures it |
| 3 | Replay the entry animation when the user comes back to the tab | No, once per visit |
| 4 | Dark mode charts | Out of scope until the app has a dark theme |
