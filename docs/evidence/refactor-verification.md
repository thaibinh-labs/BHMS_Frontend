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

## Not done or deferred

- **`act` warnings (PR6.1):** still about 910 in `room-workspace.test.tsx`. Two
  shared fixes were tried and made no difference: settling the mount inside `act`,
  and delivering query notifications inside `act`. The warnings come from Radix
  components updating after interactions; fixing them needs per-test work.
- **PR2.11 (Application Insights):** blocked on the Azure resource.
- **PR1.8 (pre-commit hooks):** optional team choice; not added.
- **Dependency refresh:** Storybook stays on 8.0 (8.6 hoists a second
  `@vitest/expect` and breaks jest-dom types) and `eslint-plugin-import` stays on
  2.29 (2.32 crashes `check-boundaries`). Playwright stays on 1.59.
- **S8-USERS-02:** not reproduced; the Users profile already saves with the new
  revision after an Access save. T9 keeps that covered.
- **Flaky e2e:** the page-system container bounding-box check and an Audit
  return-navigation test fail occasionally under parallel load and pass alone.
