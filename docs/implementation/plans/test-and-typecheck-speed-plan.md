# Test and type-check speed plan

Status: implemented, 2026-12-16. See Results; the steps below are the original proposal.

## Problem

CI is already fast. The local loop is not: types and lint take about 90 s before every commit, and the full test suite takes almost 5 minutes and fails intermittently, which forces re-runs.

## Baseline (2026-12-16)

Local: Windows 11, 12 logical cores, Node 24, one run each, with mobile header and dashboard filter changes in progress.

| Command | Time |
|---|---|
| `check-types` (app / tooling) | 22.5 s (18.8 / 3.7) |
| `lint` (app / tooling / cycles) | 66 s (52 / 10 / 4) |
| Full Vitest, 200 files, 1,930 tests, 50% workers | 284 s |

CI, `react-vite-ci.yml` on `main` (run 49579357310, 2026-12-15): 3 min 25 s wall. `static` 2 min 2 s, unit shards about 2 min each (Vitest step about 85 s), `e2e-smoke` 3 min 21 s (the longest job).

Where the test time goes (CPU seconds summed over workers): tests 752, jsdom and setup file 584, module collection 212. The setup file loads every locale catalog and the MSW server for each file, including pure `.ts` tests (84 of the 200 files). 84 tests take over 2 s each. The 40 slowest files are 76% of file time.

The full run had 5 failures. One was a real violation in in-progress code (`button-usage`), fixed afterwards. A re-run of the files left 1 failure, a 5 s timeout in `audit-contextual-links.test.tsx`.

## Results (2026-12-16)

| Measure | Before | After | Target |
|---|---|---|---|
| `check-types`, warm | 22.5 s | 7.2 s | met |
| `lint`, warm | 66 s | 9.4 s | met |
| Full Vitest | 284–305 s | 202 s (two runs) | met |
| Full-suite failures | 4–5 per run | 0 in the last two runs; 0 in three earlier runs (210–216 s) | met |

The first run without caches is slower than before (types 40 s, lint 122 s in one measurement).

| Step | Outcome |
|---|---|
| 1, 2 | Done as proposed. A deliberate type error and lint error were still reported with warm caches. |
| 3 | The failures were short waits under load. Set `asyncUtilTimeout` 5 s, `testTimeout` 15 s, `hookTimeout` 30 s for all files, and fixed one race in `startup.test.tsx`. |
| 4 | Done. |
| 5 | Done with a `// @vitest-environment node` line in 59 files instead of a workspace file; `setup-tests.ts` loads the DOM setup only when `window` exists. Those files went from 47 s to 14 s. |
| 6 | Not done: the target was met. Removing the `userEvent` keystroke delay was tried and reverted, as 3 tests failed consistently. Dependency pre-bundling (`deps.optimizer`) was also tried and gave no gain. |
| 7 | Not done: warm type check already meets the target. |

A new `.ts` test that needs no DOM should start with `// @vitest-environment node`. CI time has not been measured with these changes.

## Outside reference points

| Topic | Figure | Source |
|---|---|---|
| CI workflow duration | Median about 2.2 min; 10 min is the usual upper bound | [CircleCI 2026 State of Software Delivery](https://circleci.com/landing-pages/assets/2026-state-of-software-delivery-report.pdf) |
| TypeScript 7 native compiler | Vendor: 8–12x faster full builds | [InfoQ](https://www.infoq.com/news/2026/08/typescript-7-released/) |
| TypeScript 7, smaller projects | Independent: about 3–6x | [var.gg](https://var.gg/en/blog/typescript-native-tsgo), [CodingDunia](https://codingdunia.com/blog/tsgo-benchmarks-typescript-7-speed/) |
| Vitest settings | `threads` without isolation is fastest if tests tolerate shared state | [Vitest guide](https://vitest.dev/guide/improving-performance) |

No comparable published figure for unit-suite duration was found, so the test targets come from the local measurements.

## Targets

| Measure | Now | Target |
|---|---|---|
| `check-types`, warm | 22.5 s | 10 s or less |
| `lint`, warm | 66 s | 15 s or less |
| Full Vitest, local | 284 s | 210 s or less; stretch 180 s |
| Full-suite reliability | 4 intermittent failures in one run | 3 consecutive clean runs |
| CI wall time | 3 min 25 s | No regression |

## Steps

Measure before and after, and drop a step that doesn't pay off.

### 1. Incremental type check

Add `--incremental --tsBuildInfoFile node_modules/.cache/tsc/<name>.tsbuildinfo` to `check-types:app` and `check-types:tooling`.

Measured for the app project: 18.8 s now, 27 s on the first incremental run, 6.4 s on an unchanged re-run. A re-run after editing a widely imported file will be slower than 6.4 s.

### 2. ESLint cache

Add `--cache --cache-location node_modules/.cache/eslint/` to `lint:app` and `lint:tooling`.

Measured for `src`: 62 s cold, 5.4 s warm. Rules that read other files (`import/*`) can keep a stale result for an unchanged file. CI starts with no cache, so it still checks everything.

### 3. Remove timeouts

Reproduce the failures over repeated full runs. Fix the slow or racy test, and raise `testTimeout` only for files that are slow but correct. Do this before comparing suite timings.

### 4. `threads` pool

Set `test.pool: 'threads'`. On `src/lib` and `src/components` (64 files, 699 tests) it passed everything and went from 68.7 s to 59.4 s (14% faster). Verify on the full suite.

### 5. Run pure tests in Node

Add a `vitest.workspace.ts` with two projects: a `node` project for `.ts` tests that need no DOM, without the current setup file, and the existing `jsdom` project for the rest. Some `.ts` tests exercise hooks or browser APIs and stay in `jsdom`. Estimated saving: up to 15% of the suite (not measured).

### 6. Slowest DOM tests (only if the target is still missed)

Start with `users/create`, `tenants/create`, `tenants/edit`, `room-quick-create` and `hierarchy-create`. Scope queries with `within(...)`, since `*ByRole` over a whole page is costly in jsdom, and move cases that only check validation or payload rules down to unit tests. Keep the accessible-name assertions.

### 7. TypeScript 7 (later, needs a spike)

Use it for `check-types` only if step 1 isn't enough. Known constraints: `baseUrl` is removed (delete it; the `@/*` path is already relative), and `typescript-eslint` may not accept TypeScript 7 yet, so lint would stay on TypeScript 5. Compare diagnostics between both compilers before switching CI.

## Rejected

| Option | Why |
|---|---|
| `--no-isolate` | 106 of 699 tests failed |
| Testing Library `defaultHidden: true` | About 11% less test time on 4 slow files, but 2 of them failed with duplicate matches, and hidden elements would pass queries |
| More than 50% workers | Heavy workflow tests time out |
| More CI shards | CI is already within target |

`happy-dom` is not installed and was not measured. Try it after step 5 only if jsdom startup is still a large share.
