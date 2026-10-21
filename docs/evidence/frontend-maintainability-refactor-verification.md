# Frontend maintainability refactor — verification

- Date: 2026-10-21 (Asia/Saigon).
- Execution scope: R0–R3 of the [maintainability plan](../implementation/plans/frontend-maintainability-refactor-plan.md); current work is R3 only.
- Baseline: branch `main`, HEAD `bcaca131536add13087d8bd488ff348bd2bf9076`; clean working tree before changes.
- Runtime: Node 24.16.0; Yarn Classic 1.22.22.
- Result: R0–R3 locally complete; actual GitHub CI not run.
- R0/R1 were delivered in `c83c767`, R2 in `1ba6d83`. R3 changes are local and uncommitted; R4–R7 remain unimplemented.

## R0 — source baseline

Rechecked module boundaries, Property/API response parsing, Access authority hooks,
Property context, existing regression tests, tooling, and the earlier hardening plan.
The three demonstrated defects remain: unchecked Property access identity, pagination
boundary omissions, and the generator's extensionless `.cjs` require. Only authority
is addressed by R1; pagination/generator work remains assigned to R2/R3. Controller,
routing, key-typing, and tooling findings remain assigned to R4–R7.

Prior-review results: type/lint/build/artifact passes, 33 boundary checks, and
537 tests across 56 files. These were not freshly rerun before editing. Existing
warnings include React `act(...)` and outdated Browserslist data.

## R1 — implementation and regression scope

- Property access validates requested Property identity before returning data.
- Scoped Access uses the shared authority coordinator; global checks remain explicit.
- Identity, activity, scope-kind, Property, revision, and capability checks gate commands.
- The coordinator reads access outside the observed context query, validates the pair,
  then updates its actor/revision-scoped cache. Access uses the additive internal
  `errorScope: 'caller'` option so failures preserve mounted drafts. Default authority
  calls and explicit `revalidate()` retain context-wide failures and fail-closed capabilities.
- Existing capability/ceiling/protected Owner policy, routes, payloads, and versions stay intact.

Regression coverage includes API identity rejection without cache replacement,
scoped/global authority races and return semantics, explicit recovery, one-notification
feedback, and request counts before command dispatch. Existing Access and hierarchy
workflows cover no-op, conflict, ceiling, protected Owner, draft, and committed-write behavior.

## Execution log

| Check | Result | Notes |
| --- | --- | --- |
| Initial focused run | 75 passed, 1 failed | Reusing the coordinator initially unmounted Access recovery on authority failure; corrected error ownership instead of weakening the test. |
| Isolated recovery regression | 1 passed, 31 skipped | Diagnostic only; not a full-suite pass. |
| Intermediate focused/full runs | Failed during development | Corrected a new test's form label and retained the existing fail-closed context-capability regression by making editor error ownership opt-in. |
| Focused authority/hierarchy run | 78 passed across 4 files | Intermediate pass before final regression additions; final suite result below is authoritative. |
| Final `yarn check-types` | Passed, 14.65 s | Final source and test types. |
| Final `yarn lint` | Passed, 35.58 s | No errors or lint warnings. |
| `yarn check-boundaries` | 33 passed, 8.61 s | Existing production import restrictions remain enforced. |
| Final `yarn build` | Passed, 19.89 s | Existing outdated Browserslist warning. |
| Final `yarn check-production` | Passed, 0.25 s | 28 production files scanned after final build. |
| Documentation checks | Passed | 89 local links across the four changed/new Markdown documents; 98 unique checklist IDs. |
| Exploratory Access browser run | 32 passed, 2 failed | Login notification focus checks at 375/1280 px failed; this is not a clean browser pass. |
| Exported baseline login checks | 2 passed, 22.48 s | Untouched baseline HEAD exported to a temporary directory, sample environment, shared installed dependencies, port 4189. |
| Final `yarn test:ci` | 560 passed across 58 files, 185.26 s | Complete serial run after final source/test changes; 23 additional regression cases. Existing four `act(...)` warnings remain in the previously identified Access/router tests. |
| Final affected mock browser acceptance | 34 passed, 117.45 s | All checks in access-integration, access-d3, and access-patterns, port 4187; source held stable for this rerun. Existing color-environment/Browserslist warnings. |
| `git diff --check` | Passed | No whitespace errors; Git reports LF/CRLF conversion notices for three edited files. |

The final browser run uses `yarn playwright test e2e/access-integration.spec.ts
e2e/access-d3.spec.ts e2e/access-patterns.spec.ts --workers=1 --reporter=line` with
`PLAYWRIGHT_PORT=4187`. Do not infer the cause of the exploratory focus failures from
an isolated pass. No login notification implementation or browser assertions were changed.

R0's six and R1's eleven checklist tasks are complete. R2 and later whole-plan
acceptance are tracked separately below. The R0/R1 full-suite and browser passes supersede
intermediate development results for R0/R1 acceptance; those failures remain recorded
above rather than being presented as clean first attempts.

## R2 — shared pagination

- Baseline: `c83c767cc36fc98f760b5e9ea54d3e56481cc4bf`, branch `main`, clean working tree.
- Runtime: Node 24.16.0 and Yarn Classic 1.22.22, unchanged from R0/R1.
- Replaced page-array/ellipsis flags with one ordered sequence of page numbers and
  gap markers. The only consumer renders that sequence directly.
- First, last, and current pages are retained once. Gaps appear between omitted
  ranges, including single omitted pages. Numeric display count retains minimum 3.
- Returned normalized current/total values now also drive active labels and callback
  bounds. The component's props, callback ownership, labels, and hash prevention remain intact.
- Pagination controls wrap inside the existing footer at narrow widths, retaining
  existing primitives, tokens, and control sizing.
- Added 15 calculation and 8 presentation regressions, plus an interactive ten-page
  table story and two browser checks at 375/1280 px. Browser checks block external
  fonts, so this is fallback-font/reflow evidence, not production font acceptance.

| R2 check | Result | Notes |
| --- | --- | --- |
| Focused pagination/table tests | 26 passed across 3 files, 6.26 s | Existing 3 DataTable tests plus 23 new cases. |
| Initial typecheck | Failed in new test code | Removed three unsupported Testing Library `exact` options; string role names already match exactly. |
| Final `yarn check-types` | Passed, 9.13 s | Includes new hook, presentation tests, and story. |
| Final `yarn lint` | Passed, 29.54 s | No errors or lint warnings. |
| `yarn check-boundaries` | 33 passed, 5.73 s | No dependency-boundary changes. |
| `yarn build-storybook` | Passed, 51.55 s | Existing Storybook/Vite dependency, missing-MDX/font, Browserslist, eval, and chunk-size warnings. |
| Full `yarn test:ci` | 583 passed across 60 files, 167.25 s | 23 added cases; the same four pre-existing Access/router `act(...)` warnings, none from new pagination tests. |
| Storybook browser suite | 15 passed, 29.68 s | Existing 13 checks plus both new pagination checks; port 6187. |
| New browser-file static checks | Passed | Targeted ESLint (0.99 s) and standalone TypeScript (5.04 s), commands below; project-wide tooling expansion stays in R7. |
| `yarn build` | Passed, 14.98 s | Existing outdated Browserslist warning. |
| `yarn check-production` | Passed, 0.19 s | 28 files scanned after the fresh build. |
| Documentation/whitespace | Passed | Links, 98 unique IDs, 24 completed R0–R2 tasks, no later-phase completion, removed-flag search, and `git diff --check`. |

R2 browser command, from `apps`, with `PLAYWRIGHT_STORYBOOK_PORT=6187`:

```powershell
yarn playwright test --config playwright.storybook.config.ts --reporter=line
```

Additional static checks for the new browser file, from `apps`:

```powershell
yarn eslint e2e/storybook/pagination.spec.ts --ignore-path .gitignore
yarn tsc --noEmit --target ESNext --module ESNext --moduleResolution bundler --skipLibCheck e2e/storybook/pagination.spec.ts
```

The new browser checks navigate page 1 → 4 → 5 → 10 → 9, assert a single
`aria-current` page, check disabled last-page navigation, preserve keyboard focus
and URL ownership, and check horizontal overflow. Screenshots capture page 5 at
both widths. Both screenshots were visually inspected: active page 5 remains clear,
the desktop controls stay in one row, and mobile controls wrap without page overflow.
At R2 closure, its seven checklist tasks were locally complete; R3–R7 and final whole-plan acceptance
were pending. No feature/API, dependency, or authorization changes were made in R2.

## R3 — component generation

- Baseline: `1ba6d83` (`fix(pagination): preserve boundary pages and ordered ellipses`),
  branch `main`, clean working tree after the user-requested R2 commit.
- Fixed the explicit `.cjs` require and anchored feature discovery to the generator's
  application directory, independent of the shell working directory.
- Removed unused React/props scaffolding. Stories use type imports and current meta
  typing. Every rendered file is formatted using the existing Prettier dependency/config.
- Added `yarn check-generator`: Plop's installed engine generates shared, feature,
  and fallback components (9 files), including a long component name. ESLint uses
  the actual copied application configuration and active source rules; TypeScript
  uses the actual compiler options. No dependency or lockfile changes are required.
- Temporary workspaces contain copied configuration, empty feature directories,
  and a dependency link. Cleanup verifies the owned temp path, unlinks dependencies
  before recursive deletion, and is asserted for success and deliberately thrown failure.
- Duplicate generation is rejected without changing the existing export file.

| R3 check | Result | Notes |
| --- | --- | --- |
| Initial smoke runs | Failed in check harness | Supplied package context and copied path-sensitive ESLint/Prettier/boundary configuration instead of weakening rules. |
| `yarn check-generator` | Passed, 5.16 s | 9 generated files; shared/feature/fallback, lint, types, overwrite protection, and cleanup. |
| Generator CLI and script lint | Passed | `yarn generate --help`; focused ESLint with `--no-ignore`. |
| `yarn check-types` / `yarn lint` | Passed | 12.47 s / 33.37 s. |
| `yarn check-boundaries` | Passed | 33 checks, 4.89 s. |
| `yarn test:ci` | Passed | 583 tests across 60 files, 161.19 s; existing React `act` warnings remain. |
| `yarn build` / `yarn check-production` | Passed | 19.35 s / 0.17 s; 28 production files; existing Browserslist freshness warning. |
| Documentation links and whitespace | Passed | Local Markdown links resolve; `git diff --check` passes. |

All eight R3 checklist tasks are locally complete. Browser/Storybook runtime checks were not rerun for this tooling-only phase; generated stories passed lint and type checks. CI wiring remains explicitly assigned to R7-08. Existing browser/runtime acceptance
is separate from generator-output lint/type checks; no new application UI is introduced.

## Acceptance boundaries

Local checks, mocked browser acceptance, frozen-contract assertions, actual GitHub CI,
live backend integration, and hosting are separate evidence. This execution does not
establish actual GitHub CI, live backend authorization, database behavior, or deployment.
Full-plan mock/Storybook acceptance remains assigned to final completion. Record any
environmental blocker explicitly; do not mark an unexecuted gate passed.
