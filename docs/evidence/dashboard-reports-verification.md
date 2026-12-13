# Dashboard, reports and search — verification record

- Execution date: 2026-12-10, Asia/Saigon (UTC+07:00).
- Scope: the Dashboard, the operational and financial regions, the drilldown pages under
  `reports/:report`, and the header search. Plan:
  [Dashboard and reports](../implementation/plans/dashboard-reports-plan.md).
- Runtime: Node `v24.16.0`, Yarn `1.22.22`, branch `feat/dashboard-reports`.
- Backend contracts: `BHMS_Backend/docs/integration/reports/report-contract.md` and
  `search-contract.md`.

## 1. Local runs (commands, no browser)

| Command | Result |
| --- | --- |
| `yarn check-types` | Passed |
| `yarn lint` (whole repository) | Passed, 0 warnings |
| `yarn format:check` | Passed |
| `yarn check-boundaries` | Passed |
| `yarn check-generator` | Passed |
| `yarn build` | Passed |
| `yarn check-production` | Passed |
| `yarn test:ci` | 198 files, 1909 tests passed |

## 2. Mock browser runs (Playwright, MSW)

`e2e/dashboard-reports.spec.ts`, 11 tests, all passed against the mock dev server:

- the final figures and every region are visible;
- a Cashier sees the financial regions only;
- reduced motion shows the final values with no running CSS animation;
- a drilldown keeps the filters, and Back and the breadcrumb return to the dashboard;
- the `/` key focuses the search, and tiles and links are reachable by keyboard;
- search groups results and opens the room detail page;
- axe finds no serious or critical violation on the dashboard, a drilldown and the search results;
- the table alternative of the revenue chart lists the same amounts as the server response;
- the page does not scroll sideways at 1440, 768 and 390 px, on the dashboard and a drilldown.

Findings fixed while writing these tests:

- The Property filter button named itself `Nhà trọ`, which did not contain its visible text (axe
  `label-content-name-mismatch`). The name now includes the selection.
- The dev server's dependency scan walked test harnesses that import `msw/node`, so the mock dev
  server did not start under Playwright. `optimizeDeps.entries` now excludes `__tests__`.
- The entry animation class `duration-[240ms]` was ambiguous in Tailwind; it is now an explicit
  `animation-duration` utility.

The existing `application-shell`, `remaining-surfaces` and `accessibility` specs were edited to drop
the placeholder checks. `remaining-surfaces` and `accessibility` passed together with the shell spec
in one run (15 passed, 7 failed). The 7 failures were the shell spec: one load-induced timeout, and
the rest an allowlist of session-only API calls that the dashboard's report requests now break. The
allowlist now admits `POST /api/v1/reports/*`, and the shell spec passed on its own afterwards
(10 of 10, 2 workers). The three specs were not re-run together after that edit.

## 3. Chart chunk size (production build)

| Chunk | Raw | Gzip |
| --- | --- | --- |
| `vendor-charts` | 431.42 kB | 124.55 kB |
| `revenue-bars` + `ranked-bars` | 5.35 kB | 2.45 kB |
| Entry `index-*.js` | 198.59 kB | 67.66 kB |
| Report route chunks (`reports-*`, `use-report-filters`) | about 22.4 kB | about 8.9 kB |

- The dashboard is now a real consumer of the charts, so the build keeps them. `vendor-charts` is
  byte-for-byte the size measured by the foundation probe (431.42 kB), and the entry chunk contains
  no `recharts` code. `index.html` preloads only the vendor react, data, zod and i18n chunks.
- Compared with the probe build (entry 205.16 kB raw, 68.95 kB gzip), the entry is 6.57 kB raw and
  1.29 kB gzip smaller. The probe was a different tree, not a clean before-and-after of this
  branch, so read this as the same order of size and not as a measured saving.
- The chart budget stays an owner decision (plan section 9, question 2): 124.55 kB gzip loads only
  on the dashboard.

## 4. Not run

- No live backend run. All numbers come from MSW fixtures built to the backend contract; the
  contract tests compare against the repository snapshot, not a fresh export.
- No Storybook browser run for this change.
- No visual regression run; chart geometry is reviewed in Storybook only.

## 5. Other runs and caveats

- The OpenAPI snapshot `docs/integration/contracts/openapi-2026-12-10.json` did not contain the
  report or search operations. It was extended by hand from the backend contracts, so the drift
  tests protect the frontend against that hand-written shape. It must be replaced by a real export
  of the backend OpenAPI document.
- `app/routes/app/module-entry.tsx` and its test were removed with the last placeholder module. The
  per-route access-policy cases that test held are not replaced by an equivalent.
