# Frontend maintainability refactor — verification

- Date: 2026-10-21 (Asia/Saigon).
- Execution scope: R0/R1 of the [maintainability plan](../implementation/plans/frontend-maintainability-refactor-plan.md).
- Baseline: branch `main`, HEAD `bcaca131536add13087d8bd488ff348bd2bf9076`; clean working tree before changes.
- Runtime: Node 24.16.0; Yarn Classic 1.22.22.
- Result: R0/R1 locally complete; actual GitHub CI not run.
- Changes are local and uncommitted. R2–R7 remain unimplemented.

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

R0's six and R1's eleven checklist tasks are complete. R2–R7 and final whole-plan
acceptance remain unchecked. The final full-suite and browser passes supersede
intermediate development results for R0/R1 acceptance; those failures remain recorded
above rather than being presented as clean first attempts.

## Acceptance boundaries

Local checks, mocked browser acceptance, frozen-contract assertions, actual GitHub CI,
live backend integration, and hosting are separate evidence. This execution does not
establish actual GitHub CI, live backend authorization, database behavior, or deployment.
Full-plan mock/Storybook acceptance remains assigned to final completion. Record any
environmental blocker explicitly; do not mark an unexecuted gate passed.
