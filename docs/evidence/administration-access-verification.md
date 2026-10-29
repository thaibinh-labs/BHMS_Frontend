# D3 Access Control verification

Date: 2026-10-11. Scope: administration plan D3, AC-01–AC-08, existing A01–A13.
Built on the current PS-2/PS-3 page-system implementation. No backend, API schema,
route registration, migration, dependency or DEC-074 policy change is included.

## Delivered changes

- Removed Access validation summaries. Global/Member/Role forms use the existing
  form feedback helpers in explicit inline-only mode: first-invalid-field focus,
  associated field/group errors, zero local-validation notifications and writes.
  Other existing form consumers retain their feedback defaults.
- Safe server fields are mapped to contract fields, including indexed/Pascal-case
  assignment paths. Unindexed global assignment errors belong beside the assignment
  group. API failures use one shared notification; persistent reload/authority
  recovery controls survive dismissal without duplicating API error panels.
- Unknown returned permission identifiers remain visible and block affected
  replacement forms. Global catalog errors block editing even with cached metadata.
  Known/distinct/property-eligible checks run before writes; delegates retain the
  complete resulting permission ceiling, separate role/grant sources and self guards.
- Protected Owner is entirely read-only, including noncritical mappings, with no
  Save action. The release-1 provisional default and recovery limitation are explained.
  Shared operational roles and P-owned roles retain scope-correct writes.
- Role lists filter names/activity locally over A04/A11's complete response; no
  unsupported query parameters are sent to the API. Validated return locations
  preserve status along with existing scope/tab/search/page context.
- Role update previews show added/removed keys, activity changes and shared/local
  impact scope. Global access previews show Owner transitions and changed/removed
  assignments/grants. No authoritative affected-user count or impact API is invented.
- Owner promotion retains operational rows in the latest draft until Save.
  Toggling back restores unsaved assignments and grants; Cancel restores the saved
  baseline. Saving Owner still sends no assignments and adopts the server result.
  This supersedes the destructive staging behavior recorded in the original run.
- Overlapping explicit grants can be removed independently while the inherited
  permission stays checked/effective. Remaining explicit overlaps are preserved.
- Authority is rechecked before commands and on explicit editor reload. Delegated
  indirect-self preflight uses freshly resolved actor Property access. An initial
  authority rejection can recover explicitly without remounting or replaying a write.
- Existing semantic baselines, distinct role/user revisions, no-op/revert guards,
  dirty background-refresh protection, sibling-editor coordination, independent
  create/removal commands and saved-versus-refresh-failed recovery remain in use.

## Ownership and workflow mapping

| Gate | Source and verification |
| --- | --- |
| Page-system reuse | AccessPage/PageShell; shared UserAccessPanel in Users and legacy Access; active FormActionBar; existing catalog registrations unchanged. Access patterns, Role layout and Users workspace browser regressions. |
| AC-01 | access-common/editor-form and access-policy; contextual authority, catalog parity in administration-contract tests, unknown-key component tests and initial-authority recovery. |
| AC-02 | user-editor: all assignments, per-P roles, Owner transitions and change preview. Existing replacement/onboarding/browser tests plus inline validation and staged-Owner tests. |
| AC-03 | member-editor and PermissionPicker: scoped existing member, role/grant/effective sources, full-union ceiling, overlap removal and self/Owner guards. Policy/component and Access browser coverage. |
| AC-04 | Existing independent null-role/empty-grants removal, scoped confirmation, post-removal navigation and failed-refresh recovery. Access patterns/integration coverage; real last-readable enforcement remains server-owned. |
| AC-05 | Role name validation, complete-response local filtering, P creation with empty capabilities, exact payload and 200 handling. Component and D3 browser coverage; creation does not assign members. |
| AC-06 | Scoped role writes, protected Owner read-only, known/full-ceiling validation, impact preview and direct/indirect self checks. Policy/component and browser regressions. |
| AC-07 | Existing explicit deactivation confirmation describes membership/grant removal; reactivation preview explains no restoration. Existing synthetic lifecycle journey retained. Real rollback/invalidation remains a backend gate. |
| AC-08 | Existing useFormChanges/useAccessFormState, explicit accepted revisions and draft recovery. No-op/revert/background-conflict unit/browser coverage and unified workspace regressions. |
| Wire fields | Existing adapters/contract schemas retained; RoleWrite and RoleCreate remain explicitly projected; user/member writes carry their own revisions. Empty-role browser assertion checks exact released creation fields. |

## Current verification

Commands execute from `apps`; browser journeys use synthetic MSW data and the
configured Microsoft Edge/Playwright Chromium project. Results are recorded after
final source fixes; earlier runs that exposed failures are not acceptance evidence.

| Check | Result |
| --- | --- |
| `yarn check-types` | Passed. |
| `yarn lint` | Passed. |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | 416 tests across 42 files passed. |
| `yarn build` | Passed. |
| Access D3/integration/patterns, Role layout, Users workspace browser suites | 54 scenarios passed across the final batch (53) and targeted rerun (1); see timing note below. |
| `yarn build-storybook` | Passed. |
| Storybook page-system/shared-components browser suites | 7 passed. Port 6006 was occupied, so a temporary config used 6007 with the same suites and built artifacts; the existing service was preserved. |
| Documentation links and `git diff --check` | Passed for changed documents and final diff. |

An early browser run caught missing ARIA prop wiring during implementation. The
prop was fixed and type checking rerun. Later failures identified a Role-filter
selector mismatch and an older workspace expectation that Owner toggling restores
rows. The selector now targets the combobox by role; the no-op/revert regression
uses grant toggling, while a separate test enforces the intended Owner draft rule.
New unit-test options unsupported by Testing Library types were also corrected.
The final 54-scenario batch passed 53 tests and failed the existing notification
hover/expiry assertion in the Owner replacement journey, after its write/revision
assertions had passed. The same scenario passed an isolated rerun on unchanged
source (17.3 seconds); this is recorded as an intermittent timing failure, not an
unqualified clean full-batch pass. No assertion or timer was relaxed to address it.
Narrow Role screenshots were visually inspected; native zoom remains unverified.

No authorization, rate limit, API retry or production error boundary was weakened.

## Limits and release gates

- D3 is frontend-complete; D4/D5 remain open. Static backend inspection and mocks
  do not establish deployed authorization, last-readable/last-Owner enforcement,
  Identity revocation, PostgreSQL concurrency/retries or audit atomicity.
- No dedicated `BHMS_E2E_*` environment configuration was present and no disposable
  live dataset was supplied. Authenticated live acceptance was not attempted.
- Responsive/focus regressions reuse the existing 320/375–1440px cases and equivalent
  200% reflow viewport checks. They do not certify native browser zoom, full WCAG
  conformance or assistive-technology acceptance.
- Existing React act/build/Storybook warnings remain separate from passing checks.
- The optional protected Owner editing preference is unresolved; the plan's
  provisional read-only default is preserved. Audit reads and role impact APIs
  remain deferred.


## Role filter follow-up (2026-10-11)

Replaced the native status select with the shared Radix Select component. Role
search and status now share one row, with matching 44px minimum control heights.
Filter behavior and validated editor-return state are preserved. Type checking,
focused ESLint/component coverage and the Role-filter Playwright journey passed;
the browser journey checks alignment and viewport bounds at 375px and 1440px.
The original full-suite results above remain the D3 baseline, not a new full-suite
run for this small presentation follow-up.
