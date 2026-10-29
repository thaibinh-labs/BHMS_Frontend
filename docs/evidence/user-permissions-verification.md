# User permission simplification verification

Date: 2026-10-27.

## Implemented behavior

- User Detail and the legacy global Access user editor share ordinal assignment
  headings and compact inherited/additional/effective counts.
- Expanded permissions separate read-only role permissions grouped by module from
  editable additional grants. Stored overlapping grants remain explicit, display
  `Đã có từ vai trò`, and can be removed without removing role-derived access.
- Removed the effective-permission preview/code disclosure and change-impact
  summary. Property identity remains in the selector. Removed the now-unused
  assignment-reference component.
- Assignment removal changes only the draft. Every valid changed Save opens one
  shared confirmation; dismissal retains edits, and pending saves block dismissal
  and repeat submission. Existing page-navigation guards remain.
- Kept form/controller ownership, authority checks, revision handling, API payloads,
  validation and error handling. Additional-only picker behavior is opt-in; member
  and role editors retain their existing interaction rules.

## Local verification

- Focused Vitest: **88 passed** across Access integration (40), Users workflows
  (23), editor authority (18), permission groups (1), and navigation (6).
- Browser: **39 distinct Chromium scenarios verified** across Access integration,
  Users workspace and modal consistency. Initial run: 38 passed, one pending-save
  assertion failed because it expected background controls accessible behind a
  modal. The focused rerun passed all three scenarios after asserting the inert
  background and inactive-form submission guard correctly.
- New coverage verifies draft-only property removal, one confirmation, cancellation
  retaining edits, overlapping grants, role changes, busy dismissal blocking,
  keyboard focus, and mobile/desktop layout at 375px and 1440px.
- Existing coverage verifies failed saves opening and focusing grant errors,
  successful writes preserving untouched assignments/revisions, no-op/revert zero
  writes, Owner conversion, unknown-permission blocking and navigation guards.
- Application and tooling type checks passed. Tooling checks and workspace-test
  ESLint passed again after the final browser assertion edits.
- Full lint passed with zero errors and 73 existing nonblocking warnings.
- Architecture boundaries: **40 passed**. `git diff --check` passed.
- Expanded mobile/desktop screenshots were visually inspected under the local
  Playwright test-results directories.

These are local frontend/MSW results, not live backend acceptance evidence.


## Compact disclosure follow-up

The permission layout now replaces `Chi tiết quyền` with independent, initially
collapsed `Quyền từ vai trò (N)` and `Quyền bổ sung (N)` disclosures. The compact
count line remains above them. The Access-owned `PermissionDetails` component
accepts permission keys/metadata and is reused by creation through onboarding.
Additional-only picker mode renders modules directly, with 14px labels and module
headings, without the large category accordion headers. Both layouts use one
column on mobile and two from `sm`. Grant errors expand only the additional
section; native disclosures keep controls mounted and support keyboard operation.
No API, save-confirmation, grant or authority policy changed.

Verification for this follow-up:

- Focused Vitest: 88 passed across Access, Users workflows and editor authority.
- Application/tooling type checks and all 40 architecture-boundary checks passed.
- 42 distinct Chromium scenarios verified: 41 passed in the main run; the remaining
  disclosure test passed after correcting its relative locator. Coverage includes
  creation step 2/review, independent keyboard expansion, collapsed defaults,
  retained drafts, server-error expansion, and unchanged save safeguards.
- Mobile/desktop layout tests assert 14px module/checkbox text and exactly two
  independent disclosures per assignment. Expanded screenshots at 375px and
  1440px are captured for visual inspection.

- Follow-up full lint passed with zero errors and 73 existing warnings.
- Expanded screenshots at 375px and 1440px were visually inspected; both
  responsive layout scenarios passed again. Final tooling types and diff checks passed.


## Shared assignment pattern and Owner draft correction

Creation, global Access editing, the embedded User Detail access panel, and
property member editing now use the Access-owned `AssignmentPermissions` control.
Its inputs are role/additional keys, capability metadata, readiness, disabled
state, delegation ceiling, field/error IDs, inline error, and a change callback.
Requests, draft state, validation, revisions, and authority remain caller-owned.
The creation review remains a read-only summary.

All editors show separate role and additional disclosures and unique effective
counts. Existing explicit overlaps stay removable without removing inherited
access. Role changes preserve explicit grants; grant errors open their section.
Creation reuses this control through the existing onboarding public interface.

Selecting Owner hides assignments without deleting the latest draft. Toggling
back restores additions, removals, role selections, and extra grants. Unchanged
round trips produce no write. Cancel returns to the saved baseline; failed saves
and confirmation dismissal retain drafts. A successful Owner save sends
`assignments: []` and replaces the baseline with the server response. This replaces
the earlier regression expectation that Owner staging destroys assignment rows.

Verification includes focused integration/component tests for overlaps, delegation
ceilings, readiness, error disclosure, embedded editing, repeated Owner toggles,
failed-save/Cancel recovery, and successful conversion. Chromium checks cover all
three editor contexts at 375px and 1440px, keyboard disclosure activation, and no
horizontal overflow, alongside existing member and creation workflows. These are
local frontend/MSW checks; live backend acceptance was not performed.


Final local results for this correction:

- Vitest: 72 passed across Access integration (43), Users workflows (24), and the
  shared assignment control (5).
- Chromium: 47 distinct scenarios verified across the Access patterns/integration,
  Users workflows, and new responsive assignment suites. Initial failures were
  outdated disclosure selectors and a new test focusing a summary child span;
  the corrected existing scenarios and all six new layouts passed on rerun.
- Application/tooling types and 40 architecture-boundary checks passed.
- Full lint passed with no errors (80 nonblocking warnings); changed-file lint
  passed again after final edits. `git diff --check` passed.
- Editor screenshots at 375px and 1440px were visually inspected.
