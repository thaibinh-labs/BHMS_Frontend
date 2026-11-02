# Properties maintainability refactor verification

Date: 2026-11-02. Scope: frontend-only implementation of the approved incremental Properties refactor.

## Resulting ownership

Properties remains one feature with enforced layers:
`api → navigation → shared → hierarchy → rooms → structure → property`.
Production dependencies point to lower layers. Access retains the existing narrow
`access-reads.ts` entry point. Existing API source/contracts and wire behavior are preserved.

- Workflow components, controllers and tests now live together. The former root
  components/hooks/lib folders and old-path compatibility modules are absent.
- Navigation separates route interpretation, safe return validation and URL builders;
  pure Room scope and Structure branch transitions remain below workflow hooks.
  Shared URL contracts consumed by Audit retain application-wide ownership.
- Shared presentation owns status, choice/location fields, form framing and workspace
  links. Selectors and hierarchy filters consume explicit control models.
- Named command configuration replaces positional authority/Room booleans. Room
  configuration injects error localization and refresh ownership into shared mechanics.
- Structure separates its Building accordion, Building contents and branch controller.
  Branch readiness uses booleans rather than Building IDs/empty-string sentinels.
- Room editing separates container, body, detail fields and lifecycle fields. Draft
  projection, guarded writes and committed synchronization have dedicated modules.
  Submission uses draft/submitting/synchronizing/committed-recovery/complete phases;
  recovery retains saved identity and never repeats a committed write.
- Property create and edit/lifecycle command logic is extracted into controllers.
  Existing authority differences, semantic draft comparison and snapshot handling remain.

For orientation, Structure workspace decreased from 546 to 212 lines; Room Form
is now a small presentation container. The Room controller decreased from 449 to
354 lines, with write, synchronization and draft operations separately owned.
File length is descriptive, not an acceptance threshold.

## Verification

| Check | Result |
| --- | --- |
| Focused Properties/query-key and application workflow suites | 23 files / 295 tests passed. |
| Application and tooling type checks | Passed. |
| Architecture checks | 50 passed, including nine new internal-layer probes. |
| Full lint | Passed: zero errors; 98 existing tooling warnings; no application warnings. |
| Production build | Passed. |
| Production artifact check | Passed: 42 files. |
| Affected Chromium acceptance | All 51 unique scenarios passed across the initial selection and corrected reruns (details below). |
| Full unit suite | Final serial run: 102 files / 1,135 tests passed, exit 0 (309.33 seconds). |
| Diff whitespace check | Passed. |

The full browser selection covers compact creation, form validation layout,
Property and hierarchy workflows, UI consistency, Room browsing/workspace/scope
navigation/quick operations, quiet creation and Structure. Existing viewport,
keyboard, history, nested Floor creation, reflow and restoration assertions remain.

The first browser run had 45 passes and six failures. Three scope-navigation cases
used an outdated accessible label: both the captured baseline and current filter
use “Loại phòng”. Three hierarchy cases counted Vite module downloads in the new
`/rooms/` source folder as Room API requests. The observer now explicitly collects
API requests and retains its Property-scoped endpoint assertion. Assertions were
not removed. A rerun passed scope navigation and the other hierarchy checks; a
fresh hierarchy run after its observer correction passed all five cases.

The first full unit run had 1,134 passes and one five-second timeout in the
Structure history scenario while browser/build/lint checks were also running.
The same scenario passed in 1.5 seconds in the subsequent serial run, whose
complete result is recorded above. No assertion or timeout was changed.

Initial lint caught import ordering/formatting after extraction and formatting of
updated test locators. Those were corrected before the final successful full lint.

## Limits and workspace handling

The original staged implementation was preserved. A private pre-refactor feature
snapshot and move map were captured outside the checkout for comparison. This task
performed no staging, commits, backend/database operations or deployment.

Browser tests use the existing MSW environment. Live backend, migration application
and production acceptance were not rerun. React act warnings from application tests
and existing tooling warnings remain visible in verification logs; assertions were
not suppressed to obtain a pass.
