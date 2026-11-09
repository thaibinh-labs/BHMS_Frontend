# Frontend refactor verification

Date: 2026-11-09. Branch `refactor/frontend-foundations`, after L0–L6 of the
refactor plan. Local Windows 11 runs from `apps/`; mock (MSW) browser runs only.
No live backend run is recorded here. Compare with the
[baseline](refactor-baseline.md).

## Gate

| Check | Result |
| --- | --- |
| `check-types`, `lint`, `check-boundaries`, `check-generator`, `format:check` | Pass |
| `build`, `check-production` | Pass |
| `yarn audit --groups dependencies` | 0 vulnerabilities (178 packages) |
| `build-storybook` | Pass |

## Against the baseline

| Measure | Baseline | Now |
| --- | --- | --- |
| Unit tests | 1174 in 105 files | 1232 in 116 files, all passing |
| Unit run time | 545 s with coverage, one worker | about 140 s for `test:ci` on four workers |
| Coverage (lines / branches / functions) | 87.92 / 89.47 / 84.26 % | 88.2 / 89.71 / 84.81 %, now enforced as a floor |
| Mock e2e | — | 215 tests; 214 passed in the full run, and the one failure was fixed and its spec rerun (10 passed) |
| Lint warnings | 98 | 0, with `--max-warnings 0` |
| Translated text joined with `+` | 27 | 0, blocked by a lint rule |
| `throw {` outside tests | 15 | 8 |
| `as ApiError` outside tests | 24 | 24 (not raised; replaced only where touched) |
| JavaScript in `dist/assets` | 1,402,706 bytes | 1,425,007 bytes |
| Logo | 1.1 MB | 4 KB |
| Third-party requests from `index.html` | rsms.me font | none |

## Follow-up, 2026-11-09

- **`act` warnings (PR6.1):** about 910 down to 26 across the unit suite. Vitest
  ran `afterEach` hooks in reverse order, so Testing Library unmounted last: a
  file's `tokenStore.clear()` and late Radix and query updates hit a mounted tree.
  `sequence.hooks: 'list'` unmounts first. The 26 left are 1–5 per file in six
  files.
- **jsdom `Request`:** the stub that drops jsdom's `AbortSignal` now lives once in
  `setup-tests.ts`, replacing 13 copies and the `eager` route helper. It also fixes
  an unhandled rejection when `router-errors.test.tsx` runs alone.
- **Dependencies:** `eslint-plugin-import` 2.32 (boundary probes lint without
  `no-cycle`, which crashes on virtual files) and Storybook 8.6 (`@vitest/expect`
  and `@vitest/spy` pinned to 2.1.9). `check-boundaries` 53/53, Storybook browser
  checks 23/23, 0 audit vulnerabilities.
- **Flaky e2e:** the two named tests failed on a cold dev server, not in the test.
  The dev server now pre-bundles dependencies and pre-transforms routes at start.
  Both pass 30/30 at six workers from a cleared Vite cache.
- **S8-USERS-02:** closed as not reproduced; T9 keeps it covered.
- **Gate:** types, lint, format, boundaries, generator, build, production check
  and 1232 unit tests pass. Two full mock e2e runs: 214/215 and 213/215.

## Not done or deferred

- **Load-sensitive e2e:** under full parallel load a different test fails each run
  (Audit actor picker, Room code search, Audit calendar), and each passes alone or
  repeated. The search cases lose text typed into a debounced box right after a
  URL change; `use-room-filters` cancels the pending commit on any URL change it
  didn't make. Needs a trace of a failing run. CI uses one worker and retries.
- **PR2.11 (Application Insights):** blocked on the Azure resource.
- **PR1.8 (pre-commit hooks):** skipped by decision.
- **Playwright** stays on 1.59, matching the hand-installed browsers.
