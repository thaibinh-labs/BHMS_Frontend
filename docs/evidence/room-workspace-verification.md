# Operational Room workspace — Phase 1–2 verification

Date: 2026-10-29. Frontend-only; no backend or database modifications.

## Delivered behavior

- Shared property-scoped Room workspace; visible location controls, independent criteria
  removal, exact matching count, current Table/cards, and preserved deep links.
- Rooms/Structure/Information modes; configuration metadata disclosed on demand.
- Inline Building selection and Floor create/edit/lifecycle with isolated filter namespaces.
- Configuration Building/Floor detail pages link to Rooms and Structure without Room reads.
- Applied-location creation defaults, completion in place, and View room confirmation.
- Committed-write recovery repeats reads/invalidation only, never the POST.
- On-demand 50-option pages with debounced server search, selected identity hydration,
  inactive read targets, and later-page recovery that retains loaded options.
- Browser history for explicit selections; URL reload state and bounded list-position return.
- Existing property authority, immutable identity, exact Int64 rent, null occupant data,
  version/lifecycle and Audit contracts retained.

## Verification

Executed from `apps` on 2026-10-29:

| Check | Executed result |
| --- | --- |
| `yarn check-types` | Pass: application and tooling |
| `yarn lint` | Pass: 0 errors, 85 warnings across the repository |
| `yarn check-boundaries` | Pass: 41 architecture checks |
| `yarn test:ci` | Pass: 973 tests in the full suite |
| Focused final Room/session regression | Pass: 16 tests across 3 files |
| Requested seven browser suites plus `room-workspace` | Pass: 31 Chromium scenarios; no skips or retries |
| Final position/session browser regression | Pass: 2 Chromium scenarios repeated 3 times (6 passes) |
| `yarn build` | Pass: production compilation and bundle |
| `git diff --check` | Pass |

The full unit run preceded the final position-cache cleanup and committed-form guard
refinements. Room workspace, Room workflows and the two new session-position tests
were rerun afterward. Type checking, scoped lint and production build were also rerun.
The two position-return browser scenarios were repeated after the final changes,
including horizontal scrolling and a lifecycle command that removes the originating
row from the filtered results. They verify results-heading focus as the fallback.

The full browser command was:

```text
yarn playwright test room-browsing room-workspace hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency --workers=2 --reporter=json
```

Browser coverage includes 375, 768, 1024 and 1440 CSS-pixel viewports, the existing
720px-at-2x zoom-equivalent scenarios, and long-content fixtures. Checks cover page
overflow, full room codes/Int64 rental amounts, labelled controls, nested-selector
Escape, modal dismissal/focus, inline structure links, filtered scope, in-place creation,
Back/Forward, return scroll/focus and committed URL state after reload. Final 375px
Rooms and 1440px Structure screenshots were visually inspected. This is not physical
device testing or exhaustive browser/assistive-technology certification.

Mock reload resets its in-memory authentication; the reload scenario signs in again
and verifies that the original workspace URL/criterion survives that authentication
round trip. It does not assert production session persistence or exact reload scroll.

Focused behavior coverage includes:

- Property-only, Building-only and Floor Rooms; floor-only legacy criteria; invalid
  or contradictory identities; safe configuration/Audit returns and legacy redirects.
- Independent hierarchy search drafts, control IDs, filters, selection, pagination
  and local malformed-filter errors; selected Building outside its filtered list.
- Applied criteria, filtered counts, scope defaults, inline Floor edits/lifecycle and
  original dedicated creation outcomes.
- Committed-create read recovery with one POST; immutable identity, stale versions,
  exact Int64 rent, unknown occupant data and existing permission boundaries.
- 120-location fixture: deferred loading, 50-option requests, later-page failure with
  retained options/retry, remote search and selection beyond the first 100 records.
- Session query removal while the workspace is unmounted clears saved positions;
  delayed removal of an old revision cannot erase the current revision's entries.

Logs/reports are generated under ignored `apps/node_modules/.cache/workspace-*` and
screenshots/traces under ignored `apps/test-results`. They are local execution artifacts;
this record preserves the executed scope and result without checking generated output
into source control. Builds report an outdated Browserslist dataset advisory; no
dependency update is included in this UI change.

## Boundaries

Mock fixtures and browser checks verify frontend behavior. They do not certify live
server authorization, transactions, Audit persistence, database races, deployment,
physical devices or full assistive-technology acceptance. R6/R7 authenticated live
acceptance remains tracked by the Room integration plan.

No Tree, Drawer, Board, bulk mutation, saved view, status aggregate, Tenant lookup or
cross-Property Room discovery is introduced. Floor lists retain server code ordering;
displayOrder persistence does not imply visual reordering. Exact scroll across reload
and automatic cross-module workspace recall are outside these phases.
