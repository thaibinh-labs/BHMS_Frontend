# Hierarchy frontend acceptance

Date: 2026-10-11. Scope: I3–I5 in the
[delivery plan](../implementation/plans/missing-api-integration-plan.md).
OpenAPI remains unchanged; all 42 operations have frontend consumers.
Backend and Specification repositories are inspected authorities, not modified.

## Contract and workflow traceability

| Operations / specification | Workflow consumers | Verification |
| --- | --- | --- |
| S01–S04 / WF-AUTH-001, DEC-074 | Existing Session adapters and protected shell | HTTP/session unit tests, application-shell and authentication browser regressions |
| A01–A13, U01–U07 / MG-06, DEC-074 | Existing Users/Access workflows with separate writes | Users/Access focused and browser suites, protected Owner, assignment preservation and scope isolation |
| S05/S06/A07, M01–M04 / REQ-PROP-001,004,005, WF-PROP-001 | Property directory/detail/create/edit/lifecycle | Property workflow/context tests and responsive browser journeys |
| M05–M10 / REQ-PROP-002–005, BR-PROP-002,006,007 | Property's Building list; Building create/detail/edit/lifecycle | Building focused tests and nested browser journeys |
| M11–M16 / REQ-PROP-002–005, BR-PROP-002–007 | Building's Floor list; Floor create/detail/edit/lifecycle | Floor focused tests and nested browser journeys |
| All 42 frozen methods/paths/statuses | Central API builders and existing/new adapters | administration-contract exhaustive operation tests plus hierarchy schema/identity tests |

API coverage, focused checks, browser acceptance and live acceptance remain
separate statuses in the [operation matrix](../integration/hierarchy-api-coverage.md).
No Audit read, relationship-summary, Room, occupancy or cascade API is invented.

## Recovery and ownership review

- Local validation and semantic no-op submission produce zero writes/toasts;
  code/name/reason/order errors focus an associated visible field.
- Parent and entity UUIDs are validated before caching. Legacy branch query
  markers are rejected on selected hierarchy routes; directory/create normalization
  clears stale branch selection independently of remembered Property.
- Property/Building/Floor commands use accepted versions and authoritative results.
  Stale or background changes preserve drafts; reload explicitly confirms discard.
  Nullable order uses the request schema for semantic equivalence and wire values.
- Actor/capability and ancestor status are rechecked before commands. Global Property
  creation/lifecycle remains distinct from Property-scoped hierarchy management.
  Failed parent/target reads suppress writable entry actions without replacing drafts.
- Pending commands disable fields, duplicate submits and unsafe dismissal. Existing
  guard owns parent navigation and scope changes. Dialogs restore focus.
- Immediate edit followed by Escape exposed a draft-registration race. The shared
  guard now registers before paint and reads current registrations synchronously;
  hierarchy dialog exits always consult it. The browser regression checks that
  staying in the dialog preserves the newly entered value.
- Permission loss, server field validation and API conflicts use single feedback
  ownership. A committed save with failed refetch retains success and accepted
  facts, emits one warning, and cannot replay the write. Unknown results require
  reconciliation; there is no automatic business/transport retry.
- Query keys and invalidation retain actor/access-version and parent identity;
  filter variants of the relevant branch refresh without globally clearing caches.
- User onboarding assignments, access replacements, protected Owner presentation,
  independent global Users scope and existing Session boundaries are preserved.

## Verification results

- Complete application browser suite: 102/102 passed in the final serial run.
- Storybook browser suite: 13/13 passed; Storybook production build passed.

- Complete unit/integration suite: 486 tests across 49 files passed, serial workers.
- TypeScript, complete source ESLint and production build passed.
- Focused frontend acceptance: pending writes, permission loss, background revision,
  committed refresh failure and server order-field mapping passed (5/5).
- Nested browser acceptance covers 375/768/1440px create/edit/lifecycle, parent-list
  filter return, descendant denial, zero Room requests and read-only navigation.
- Keyboard/zoom verification uses a context initialized at 720×500 CSS px / DPR 2,
  equivalent to 200% reflow on a 1440×1000 display. It checks the entire dialog is
  in the viewport, draft-preserving Escape/discard, focus return and page overflow.
  CSS-root zoom and changing metrics after page creation were rejected as inaccurate
  substitutes after inspecting screenshots. Native browser zoom controls are not
  automated; this evidence establishes equivalent reflow/rendering, not assistive
  technology certification.
- Storybook is built locally and served on isolated port 6011 because port 6006 is
  already occupied. The temporary verification config preserves the repository's
  tests/projects and overrides only host/output paths. The existing service is
  untouched; no permanent configuration workaround is introduced.
- Earlier application runs exposed notification test synchronization issues:
  geometry was sampled during entrance animation and pointer exit used a window
  boundary. Tests now await the visible phase and hover a known external field;
  the exact 44px and expiry assertions are unchanged. The isolated suite passed
  5/5 afterward. A separate root-navigation load timeout passed on isolated rerun.

Commands run from `apps`: `yarn test --run --maxWorkers=1 --minWorkers=1`,
`yarn check-types`, `yarn lint`, `yarn build`, `yarn build-storybook`,
`PLAYWRIGHT_PORT=3011 yarn playwright test --workers=1 --reporter=line
--output=test-results/hierarchy-complete`, and Storybook Playwright using the
isolated temporary configuration. Screenshots/runner output are local generated
artifacts and are not committed.

## Verification limits

All browser results use isolated synthetic MSW fixtures. No production hierarchy
write or authenticated live acceptance is performed here. I6 remains pending:
real authorization, stale sessions, PostgreSQL concurrency, audit atomicity,
dedicated live fixtures and cleanup require separate evidence. Room-dependent
checks remain deferred by the current contract/specification boundary.

Existing build advisories include large JavaScript chunks and Storybook's missing
optional interactions addon/legacy story pattern. Successful builds/tests do not
claim those independent configuration or bundle-size concerns were fixed.
