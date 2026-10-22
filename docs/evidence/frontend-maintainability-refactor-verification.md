# Frontend maintainability refactor — verification

- Latest execution: 2026-10-22 (Asia/Saigon); initial execution: 2026-10-21.
- Execution scope: R0–R7 of the [maintainability plan](../implementation/plans/frontend-maintainability-refactor-plan.md); current work is R7 only.
- Baseline: branch `main`, HEAD `bcaca131536add13087d8bd488ff348bd2bf9076`; clean working tree before changes.
- Runtime: Node 24.16.0; Yarn Classic 1.22.22.
- Result: R0–R7 and final local acceptance complete; actual GitHub CI pending.
- R0/R1 were delivered in `c83c767`, R2 in `1ba6d83`, R3 in `fdae69d`, R4 in `fda59bd`, R5 in `e8af537`, R6 in `e4029dc`. R7 implementation and local acceptance are complete.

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

## R4 — controller and presentation ownership

- Baseline: `fdae69d` (`fix(generator): produce validated component scaffolding`),
  branch `main`, clean working tree after the user-requested R3 commit.
- Access scope, capability reads, mutation feedback, and editor authority now live
  in focused feature hooks. Server-field mapping lives in `lib/access-form-errors.ts`.
  All consumers import their new owners directly; the superseded `editor-form.tsx`
  module and shared FieldError re-export were removed. The authority tests moved
  beside the hook. Permission controls, confirmations, and recovery JSX remain in
  components; the named onboarding collaboration exports are unchanged.
- Extracted `useBuildingForm` followed by `useFloorForm`. Controllers own drafts,
  submission/reload, parent reads, cache adoption, retry and navigation handlers.
  Field JSX, dialog framing, and page composition remain in their components.
  Shared hierarchy recovery moved to a hook; Property forms only change its import.
- Reused existing draft, command, semantic-change, and recovery behavior. Building
  versus Floor parent activity, order parsing, lifecycle endpoints, and numeric
  versions remain explicit. No new form framework, dependency, API or policy change.
- A TypeScript AST/printer comparison confirmed original controller statements
  and submit bodies match their extracted implementations. Existing tests already
  cover invalid/no-op writes, pending dismissal/duplicates, conflicts, recovery,
  focus, and return context. Extended only the existing background-refresh test
  with the missing Building case; Floor remains covered.
- Initial validation found extraction import-order/duplicate/unused-import issues;
  these were corrected. An initial full test run became invalid when the authority
  test was moved during execution; the final suite runs against settled source.

| R4 check | Result | Notes |
| --- | --- | --- |
| `yarn lint` | Passed | Source lint, including new hooks and moved tests. |
| `yarn build` | Passed | Includes TypeScript; existing Browserslist freshness warning. |
| `yarn check-boundaries` | Passed | 33 checks; no controller imports from mixed feature component modules. |
| `yarn check-production` | Passed | 28 production files. |
| `yarn check-generator` | Passed | Nine generated files, lint/types, overwrite protection, cleanup. |
| `yarn test:ci` | Passed | 584 tests across 60 files, 178.86 s; existing four React `act` warnings. |
| Affected mocked Chromium workflows | Passed | 36 checks, 159.46 s; hierarchy, compact modals, Access integration/D3, Users workflows. |

The initial browser run passed 34/36 checks. Two checks lost page state during
concurrent source cleanup (toast focus and conflict recovery); the latter snapshot
showed an unexpected login page. The complete rerun passed all 36 checks against settled source. No runtime
code or browser assertions were changed to obtain a pass.

Browser command, from `apps`:

```powershell
yarn playwright test e2e/hierarchy-workflows.spec.ts e2e/compact-property-modals.spec.ts e2e/access-integration.spec.ts e2e/access-d3.spec.ts e2e/users-workflows.spec.ts --workers=1 --reporter=line
```

All 14 R4 tasks are locally complete. Documentation links, checklist ownership,
and `git diff --check` pass. Actual GitHub CI, live backend integration, and
whole-plan final acceptance remain separate. R5–R7 are not implemented by this phase.

## R5 — Property route interpretation

- Baseline: `fda59bd` (`refactor(forms): separate controllers from presentation`),
  branch `main`, clean working tree before this phase.
- `propertyRouteContext` now returns explicit selected targets: Property detail,
  Building create/detail, Floor create/detail. Named `propertyId`, `buildingId`,
  and `floorId` are narrowed by the target. Validation and scope rules remain in
  this parser; dispatch no longer splits pathname or reads numeric segments.
- Removed the `future` flag. Dispatch consumes the typed target and preserves
  existing component keys. Directory/create stay detached; missing scope is
  canonicalized by the existing provider; contradictory scope remains rejected.
  Return parsing and immediate-parent filter restoration are unchanged.
- Router conversion uses an explicit lazy module contract for components and
  QueryClient-bound loader/action factories. A complete route-ID map retains
  explicit dynamic imports and the existing deferred-module fallback. Route and
  page catalogs retain their current responsibilities and URLs.
- Added parser coverage for all five selected surfaces, trailing slashes,
  canonical/missing/contradictory scope, malformed branches/IDs and unrelated paths.
  Added real-provider deep-link rendering for all five targets and lazy resolution
  coverage for every module. Existing directory/create and return-state tests remain.

| R5 check | Result | Notes |
| --- | --- | --- |
| Type checking | Passed | `yarn check-types`. |
| Focused tests | Passed | 93 tests across 4 files, 64.93 s: navigation, router, hierarchy, Property context. |
| `yarn lint` | Passed | Source lint, 102.48 s. |
| `yarn build` | Passed | Includes TypeScript, 42.45 s; existing outdated Browserslist warning. |
| `yarn check-boundaries` | Passed | 33 checks, 14.40 s. |
| `yarn check-generator` | Passed | Nine files; lint/types, overwrite protection and cleanup, 33.48 s. |
| `yarn check-production` | Passed | 28 production files, 0.82 s. |
| `yarn test:ci` | Passed | 620 tests across 60 files, 265.52 s; existing React `act` warnings. |
| Affected mocked Chromium workflows | Passed | 16 checks, 166.61 s; hierarchy, Property workflows, compact modals and administration foundation. |

Browser command, from `apps`:

```powershell
yarn playwright test e2e/hierarchy-workflows.spec.ts e2e/property-workflows.spec.ts e2e/compact-property-modals.spec.ts e2e/administration-foundation.spec.ts --workers=1 --reporter=line
```

All nine R5 tasks are locally complete. Documentation links, 98 unique checklist
IDs (55 completed in R0–R5), removal of the old dispatch flag/splitting, and
`git diff --check` pass. R6 query-key migration and R7 tooling/final whole-plan
acceptance remain pending.
Actual GitHub CI and live backend integration are separate evidence.

## R6 — query-key contracts and matching

- Baseline: `e8af537` (`refactor(routing): centralize property route interpretation`),
  branch `main`, clean working tree after the user-requested R5 commit.
- Generic readonly actor tuples retain literal resource positions. Exported hierarchy,
  Users, Access and combined key unions derive from their typed factories. List
  factories accept existing read-input contracts; the hierarchy list type now lives
  in shared contracts with its existing feature export retained for compatibility.
- Access callers use named users/user/member/roles factories, including the scoped
  hooks. Removed the variadic scoped factory. Header Property options have a named
  factory preserving the exact `properties`, `switcher-options` tuple.
- Centralized shape validation, actor identity and named resource decoding in
  `query-keys.ts`. Refresh, Property cancellation, feedback/session consumers and
  hierarchy acceptance tests no longer decode tuple positions themselves. Member
  removal skips its named member resource rather than searching arbitrary values.
- Authority-changing refresh stays actor-wide across revisions and unknown resources.
  Ordinary profile/hierarchy policies retain their valid read dependency sets,
  parent identity and revision boundaries. Resource matching rejects malformed and
  unrelated keys, including credential-bearing list shapes. Property cancellation
  selects actual Property-bound resources, excluding unrelated account IDs.
- Tests cover exact tuple values for every factory, anonymous/global sentinels,
  malformed keys, actors/revisions, Property/Building/target-user partitions, Header
  options, ordinary versus authority refresh, cancellation and feedback aggregation.
  Compile-time assertions verify readonly tuples and read-input parameter types.
  No HTTP contracts, command payloads, new dependencies or credentials enter keys.

| R6 check | Result | Notes |
| --- | --- | --- |
| Focused query/cache tests | Passed | Query-key, read-feedback and session-cancellation suites; final full suite below supersedes the initial focused run. |
| `yarn lint` | Passed | 83.63 s. |
| `yarn build` | Passed | Includes type checking, 39.22 s; existing outdated Browserslist warning. |
| `yarn check-boundaries` | Passed | 33 checks, 16.82 s. |
| `yarn check-generator` | Passed | Nine generated files, lint/types, overwrite protection and cleanup, 16.59 s. |
| `yarn check-production` | Passed | 28 fresh production files, 0.33 s. |
| `yarn test:ci` | Passed | 656 tests across 60 files, 267.64 s; existing React `act` warnings. |
| Affected mocked Chromium workflows | Passed with rerun | Initial 32/33 passed; all 9 Users checks passed on rerun, 39.29 s. |

Browser command, from `apps`:

```powershell
yarn playwright test e2e/users-workflows.spec.ts e2e/access-integration.spec.ts e2e/access-d3.spec.ts e2e/hierarchy-workflows.spec.ts --workers=1 --reporter=line
```

The initial browser failure was a 30-second timeout waiting for the login Email
field in the self-profile scenario, before reaching the edited workflow. The entire
Users file passed on rerun with unchanged code, assertions and timeout:

```powershell
yarn playwright test e2e/users-workflows.spec.ts --workers=1 --reporter=line
```

All 12 R6 tasks are locally complete. Documentation links, 98 unique checklist IDs
(67 complete in R0–R6), obsolete-consumer search and `git diff --check` pass.
R7 tooling/final whole-plan acceptance, actual GitHub CI and live backend integration
remain separate. R6 changes remain local and uncommitted.

## R7 — tooling, documentation and final local acceptance

- Baseline: `e4029dc` (`refactor(cache): type query keys and centralize resource matching`),
  branch `main`, clean working tree after the user-requested R6 commit.
- `check-types` aggregates `check-types:app` and `check-types:tooling`. The new tooling
  config includes maintained E2E (including live sources), Playwright, Vite and
  Storybook roots; dependencies, builds, reports and raw templates are excluded.
- `lint` aggregates application and tooling checks. Tooling includes E2E, Storybook,
  root configuration, Node scripts and generator implementation. RTL/Vitest rules
  apply only to source tests/helpers, Playwright rules only to E2E. Production
  restriction/cycle rules remain active. Two regression checks verify these scopes
  and maintained tooling type roots; the boundary suite now has 35 checks.
- Storybook configuration uses its installed types and an ES-module default export;
  decorator typing is explicit. Removed the empty MDX glob because no such sources
  exist. Tooling formatting/import fixes retain browser assertions and behavior.
  The shared mock fixture now exports only its consumed `expect` and `Page` symbols
  alongside its custom test fixture, removing an ambiguous wildcard re-export.
- CLI CI now runs `check-generator`. No tracked hook, hook-path setting, lifecycle
  script or command referenced lint-staged. Removed its dormant configuration and
  dependency using Yarn: 24 obsolete lockfile selectors removed, zero added, zero
  retained version changes. A frozen install succeeds.
- Updated setup, standards, tests and module boundaries for actual commands,
  controller ownership, typed routing, authority, query-key matching and evidence
  boundaries. No new dependency, application feature, API or deployment change.

| Final check | Result | Notes |
| --- | --- | --- |
| Frozen install | Passed | Existing Yarn `url.parse()` deprecation; install/removal also reports existing peer/workspace warnings. |
| Aggregate types | Passed | Application plus tooling configuration. |
| Boundary/tooling regression checks | Passed | 35 checks. |
| Generator | Passed | Nine generated files, lint/types, overwrite protection, success/failure cleanup. |
| Aggregate lint | Passed | 115.55 s; 0 errors, 61 baseline Playwright warnings independently reproduced against committed R6. |
| Full serial Vitest | Passed | 656 tests across 60 files, 317.96 s. |
| Production build/artifacts | Passed | Build 46.99 s; 28 production files scanned in 0.49 s. |
| Storybook build/browser | Passed | Build 111.67 s; all 15 browser checks, 36.47 s, port 6187. |
| Full mock browser suite | Passed | All 108 checks in 15 files, 505.15 s; single worker, port 4187; no retries/reruns. |

Warnings are kept visible rather than disabled: Playwright viewport conditionals,
conditional assertions, two notification-lifetime waits and the guarded live skip
are the committed baseline. Other existing warnings: four React `act` messages in
serial tests; outdated
Browserslist data; Storybook/Vite CJS API deprecation, two `telejson` eval locations,
and chunks above 500 kB. The empty-MDX-glob warning is removed. Final execution
counts are recorded in the table. Live specs are typechecked/linted but not executed here.

Final browser commands, from `apps`, with unused ports:

```powershell
$env:PLAYWRIGHT_PORT = '4187'
yarn playwright test --workers=1 --reporter=line
$env:PLAYWRIGHT_STORYBOOK_PORT = '6187'
yarn playwright test --config playwright.storybook.config.ts --reporter=line
```

Coverage is split by layer: full mock journeys exercise scoped/global Access,
role/member editing, onboarding, hierarchy commands, deep links, list returns,
keyboard and busy-dismissal behavior. Serial workflow tests additionally exercise
hierarchy conflict, obsolete authority and committed-save/refresh-failure recovery.
Storybook checks cover ten-page pagination first/middle/last, keyboard focus and
375/1280 px reflow. No live backend or hosted behavior is inferred from these runs.

All 14 R7 tasks, seven final verification tasks and ten completion criteria are
locally checked: 98 unique checklist IDs, 98 complete. C-07 records remote CI as
explicitly pending; it does not certify remote execution. All 27 local Markdown
links in the six updated guidance/evidence files resolve. Obsolete-consumer,
removed-dependency, source-scope and whitespace checks pass. No `src` files changed
in R7. The CI workflow parses and contains every required local CLI gate.

Actual GitHub CI is **pending**: this R7 delivery has not been pushed or executed
by GitHub Actions. Local workflow-equivalent checks do not count
as a successful remote run. Live backend and hosted acceptance remain outside scope.

## Acceptance boundaries

Local checks, mocked browser acceptance, frozen-contract assertions, actual GitHub CI,
live backend integration, and hosting are separate evidence. This execution does not
establish actual GitHub CI, live backend authorization, database behavior, or deployment.
Full-plan mock/Storybook acceptance passed locally as recorded above. Actual
GitHub CI remains pending. Record environmental blockers explicitly; never mark
an unexecuted gate passed.
