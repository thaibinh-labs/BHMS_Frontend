# Audit API integration - implementation evidence

- Date: 2026-10-22.
- Execution scope: A0-A5 implementation and frontend acceptance; A6 live preflight.
- Status: A0-A5 implemented and frontend-verified. A6 remains blocked pending approved isolated live fixtures and credentials.
- Plan: [Audit integration checklist](../implementation/plans/audit-api-integration-plan.md).
- Frontend baseline: `63be9b0f9828c41879ce2cf34cefb2610e9acab7` (`main`).
- Backend source baseline: `148251113cca30f965302bcf91d07473c760b7c3`.
- Supplied OpenAPI SHA-256: `ABD43DB1417611D35F3BBDF7BD68DD1F558659F842C646BC7E764F20BEEE1FFC`.

## UI redesign follow-up — 2026-10-22

This follow-up supersedes the earlier event-sheet presentation and focus-trap
acceptance below. Those sections retain the original integration evidence.
Backend contracts, authorization, redaction and cursor semantics are unchanged.

- Lists compose PageShell/PageContent/ContentActionBar, shared Select controls,
  explicit exact-code input mode, inline validation and a compact Apply/Reset row.
  Resource type is a primary filter. Permanent input descriptions are removed.
- DataTable retains time, actor, action, resource, scope, outcome, reason code and
  shared native detail links at every width, within its labelled scroll region.
- `/app/audit/:eventId` is a registered wide detail page. Card/PageSection groups
  separate event facts, historical access, field/before/after changes, reason,
  related investigations and technical identifiers. Redaction flags remain authoritative.
- A shared authorized route layout retains cursor batches, actor labels and both
  vertical/horizontal list scroll plus initiating-link focus (URL and accessible-label
  identity distinguish the action link from the Eye link). Direct detail entry
  makes no list request. Legacy `?eventId=` links redirect without adding a history entry.
- Scope switching from detail returns to a clean scoped list. Detail authority loss
  also suppresses the cached list. Actor/Property labels use available authorized
  information with explicit ID fallbacks; there are no per-row enrichment requests.

### Current verification

- Focused Vitest: **171 passed across 12 files**, one worker. Included audit workflows,
  contextual links, administration integration, Property context, router, URL helpers,
  adapters, filter validation, query keys, mock handlers and session cache boundaries.
- `yarn check-types`: application and tooling checks passed.
- `yarn lint`: passed with **0 errors and 62 existing tooling warnings**.
- `yarn check-boundaries`: **38 passed**.
- Mock Chromium: **28 passed** across `audit-history.spec.ts` (14),
  `administration-foundation.spec.ts` (5), and `remaining-surfaces.spec.ts` (9),
  one worker. Audit layouts cover 375/768/1024/1440px and 720 CSS px at DPR 2
  (200% equivalent reflow, not native browser zoom). Tests include native links,
  Back/Forward, exact-code keyboard focus, actor-label retention, direct-detail
  loading without list reads, cursor restoration, same-URL Eye-link focus and
  horizontal scroll restoration, contextual dirty guards and scope reset.
- Final audit-source lint and application/tooling types were rerun after the focus
  restoration correction and passed. Both staged and unstaged diff checks passed.

Desktop list/detail and 375px detail screenshots were visually inspected from
Playwright's synthetic MSW output. This verifies the observed layouts only;
no claim of a complete accessibility or native zoom audit is made.

The unit run emits React/Radix `act` warnings in the existing contextual User menu
journey; assertions pass. Current acceptance uses settled sources.

Commands run from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn vitest run src/features/audit src/lib/audit src/config/audit-navigation.test.ts src/testing/mocks/audit-handlers.test.ts src/lib/session/session-cache-boundary.test.tsx src/app/__tests__/audit-workflows.test.tsx src/app/__tests__/audit-contextual-links.test.tsx src/app/__tests__/administration-integration.test.tsx src/app/__tests__/property-context.test.tsx src/app/__tests__/router.test.tsx --maxWorkers=1 --minWorkers=1 --reporter=dot
yarn playwright test e2e/audit-history.spec.ts e2e/administration-foundation.spec.ts e2e/remaining-surfaces.spec.ts --workers=1 --reporter=list
```

No authenticated live-backend, PostgreSQL, CI or deployment verification was run
for this UI follow-up. The A6 dataset/credential boundary below remains unchanged.

## A0 - Baseline and reconciliation

At inspection the frontend already contained the uncommitted Audit plan and its
README index link. These changes are retained. The backend contained an unrelated
README edit and an untracked centralized-error-messages plan; neither was modified.

The supplied OpenAPI has 52 operations. The earlier frontend boundary covered 42;
the difference is four Audit reads plus six Room operations. A1 adds adapters and
mock support, not consuming UI workflows, so this slice does not increase the
count of workflow-integrated operations.

Sources inspected:

- [MG-06 requirements](../../../BHMS_Specifications/01-domain/user-permission-audit-specification.md):
  `REQ-AUDIT-006` maps to scoped search and investigation; `REQ-AUDIT-007` maps to
  scope and safe response projection. `WF-AUDIT-002` maps to filter/open/deny/mask/empty outcomes.
- [Backend read contract](../../../BHMS_Backend/docs/integration/audit/audit-read-api-contract.md),
  [endpoints](../../../BHMS_Backend/src/Web/Endpoints/AuditEvents.cs),
  [Web DTOs](../../../BHMS_Backend/src/Web/Contracts/AuditContracts.cs),
  [validation](../../../BHMS_Backend/src/Application/Audit/AuditQueryValidation.cs), and
  [cursor normalization](../../../BHMS_Backend/src/Application/Audit/AuditReadSession.cs).
- [Query handlers](../../../BHMS_Backend/src/Application/Audit/AuditQueryHandlers.cs) and
  [safe projection](../../../BHMS_Backend/src/Application/Audit/Visibility/AuditReadProjector.cs).

| Operation | OpenAPI / source reconciliation | A1 boundary |
| --- | --- | --- |
| GET `/api/v1/audit-events` | Exact filters; protected cursor page; optional paired dates; limit 1-100/default 50 | Validated adapter and selected-Property response check |
| GET `/api/v1/audit-events/{eventId}` | Safe event/actor/changes/reason DTO; all three redaction flags required | Event ID and selected-Property response checks |
| GET `/api/v1/audit-events/actors` | Scoped current names/status; paired dates/search; limit 1-50/default 20 | Independent adapter; no account-administration dependency |
| GET `/api/v1/audit-events/filter-options` | Four code-label arrays; historical action/resource codes remain extensible | Validated metadata adapter |

Query parameter names in the supplied OpenAPI are PascalCase, such as `PropertyId`,
`FromUtc`, `Limit`, and `Cursor`. Response fields are camelCase. Shared request
normalization maps only validated filters to those wire names.

Backend endpoints declare 400/401/403/404 Problem Details and `private, no-store`.
The adapters preserve shared HTTP error normalization and cancellation, including
other transport failures. Cursor rejection is `validation_failed` with a cursor
field error; field-key mapping handles PascalCase/camelCase. No change to existing
401 refresh behavior was required.

Backend accepts cursor-only or matching repeated filters. This client intentionally
uses cursor-only continuations, as agreed in the plan. It preserves token bytes and
lets the HTTP serializer encode once. No cursor decryption, totals, or page-number
abstraction was introduced.

No contract conflict blocks A1. Current-reader authorization, SQL scope, field
visibility, encrypted cursors, and private HTTP caching are backend responsibilities.
The frontend validates safe response shape and refuses mismatched requested IDs/scopes;
it does not reconstruct hidden values or certify backend enforcement.

### Contextual insertion points for A4

| Surface | Existing insertion point | Boundary to preserve |
| --- | --- | --- |
| Property | `PropertyDetail` PageShell actions | Contextual audit.read; Property-wide target |
| Building | `BuildingDetail` PageShell actions | Exact Building target under loaded P |
| Floor | `FloorDetail` PageShell actions | Exact Floor target under loaded P |
| Global User | `UserWorkspace` PageShell actions in app composition | Distinct target-history/actor-activity; existing draft guards |
| Role | `RoleEditor` passes actions through existing `AccessPage` | Current local/global scope, loaded role, no create-form link |

`config/audit-navigation.ts` supplies neutral URL composition for these future
links. No new feature-to-feature exception is required. The existing Audit route,
availability flag, and placeholder remain unchanged in A0/A1.

### Live prerequisite inspection

Presence-only inspection found all existing live-test inputs absent from this
process: Owner email/password, Delegate email/password, Property/member IDs,
member grant, dataset marker, and API URL override. `apps/.env` contains no
`BHMS_E2E_*` configuration. The repository has example configuration and the
existing live preflight; examples are not usable credential/dataset evidence.

Audit-only/denied actors, historical/redacted events, and enough records for cursor
traversal have not been verified in a live fixture. No authenticated requests,
backend tests, PostgreSQL checks, or deployment checks were run for A0/A1.
No credential values were displayed or copied. A6 remains pending.

## A1 - Implemented foundation

- Centralized four Audit routes and feature-owned response schemas/adapters.
- Shared request validation, exact-code trimming, timestamp/dependency checks,
  cursor-only requests, wire-name mapping, and field-error mapping.
- Neutral typed URL parsing/building, date-mode validation, and bounded internal
  return destinations. URL scope validation does not grant authority.
- Audit event/actor/detail/metadata keys with actor/revision/Property ownership;
  named decoding participates in existing Property cancellation and session cleanup.
- Synthetic MSW global/P/Q, inactive actor, historical-code, minimized/redacted,
  multi-page, old-event, invalid-cursor, and error fixtures. Stateful mock cursors
  bind reader/revision/purpose and recheck the current simulated scope.
- Focused adapter/contract/URL/cache-policy tests and mock-handler integration tests.

Shared request types live in `lib/audit-search.ts` so config/query keys do not import
feature modules. Audit response types remain under `features/audit/api`. At the A1 checkpoint no UI,
filter controller, actor picker, automatic query policy, or contextual link has
been enabled yet. Their integration remains A2-A4.

Mock limitations: cursor storage is an in-memory simulation, not encryption or
PostgreSQL keyset traversal. Staff detail fixtures intentionally use conservative
redaction rather than duplicating the backend's complete policy matrix. These
tests prove client behavior against synthetic contracts only.

## A0/A1 verification

Initial checks exposed two existing test drift issues: a removed
`getPropertyAccess` export was still imported from Properties, and one global-User
query-key assertion still expected the former Access-specific tuple. Tests now
reference `features/access/authority-reads` and the existing shared Users key.
Application behavior for these existing APIs was not changed.

The neutral URL helper also materializes paired seven-day timestamps when recent
mode targets an exact resource/workflow. Otherwise the server would legitimately
default that exact-target request to all history. Central recent mode retains the
server's default effective period. No new retention limit was added.

| Check | Result |
| --- | --- |
| Full `yarn test:ci` | 67 files / 730 tests passed; existing React act warnings appeared |
| Final focused Vitest rerun after validation refinements | 8 files / 111 tests passed |
| `yarn check-types:app` | Passed; also covered by the production TypeScript build |
| Changed-source ESLint, including adjusted baseline tests | Passed again after final validation refinements |
| `yarn check-boundaries` | 38 checks passed |
| `yarn build` | Passed on settled source; existing outdated Browserslist data advisory |
| `yarn check-production` | Passed, 29 generated files checked |
| `yarn check-types` | Application check passed; tooling check failed on two existing nullable href assertions in `e2e/properties-ui-consistency.spec.ts:29,211` |
| `yarn lint` | Failed on 23 existing import-order/format errors in unchanged Access, hierarchy, account, and mock source files; tooling lint was not reached |
| `git diff --check` and relative documentation links | Passed; Git emitted existing LF/CRLF conversion notices |

The full suite ran while final small validation refinements were being completed;
the focused rerun checks the settled Audit source and affected policy/cache tests.
The production build is also repeated after those final edits. Repository-wide
lint/type failures are not presented as successful gates and remain an A5 concern.
No browser acceptance is claimed for an API-foundation-only slice.

Final focused command, run from `apps`:

```powershell
yarn vitest run src/lib/audit-search.test.ts src/lib/audit-query-keys.test.ts src/lib/query-keys.test.ts src/config/audit-navigation.test.ts src/features/audit/api/audit.test.ts src/testing/mocks/audit-handlers.test.ts src/lib/session/session-cache-boundary.test.tsx src/features/properties/api/properties.test.ts --maxWorkers=1 --minWorkers=1
```

Changed-source ESLint covered those eight test files and their changed production
modules: Audit adapters/contracts, shared filters, neutral navigation, route/key
definitions, mock fixtures/handlers, and the session-cleanup test additions.
The final production artifact check was rerun against the final build and passed.

A0 and A1 were checked at this checkpoint. A2-A6 remained pending then; the A1
delivery did not enable UI reads or establish live acceptance. A2 evidence follows.

## A2 - Central history and actor search (2026-10-22)

### Delivered workflow

- The authorized `/app/audit` route is available and registered as a fluid list.
  Existing `AdministrationRoute` contextual authorization remains in front of reads.
- AU-01 history, AU-03 actors, and AU-04 metadata have consuming workflows. AU-02
  remains an adapter only; no event panel, row-detail navigation, or contextual
  entity-history entry is enabled by A2.
- Filter edits stay local until Apply. Applied values are URL-backed; removing a
  chip commits a new search. Reset retains the entry target/period; clear-target
  returns to central history. Browser Back restores committed filters.
- Seven-day/default, thirty-day, custom offset-aware ranges, and exact-target
  all-history mode respect backend defaults. Dates display UTC+07:00 with four-digit years.
- Action/resource metadata supplies suggestions with exact-code fallback. Metadata
  failure does not block usable results. Historical codes are not rejected by a current catalog.
- Actor lookup opens on demand, debounces 300 ms, pages with cursor-only requests,
  includes inactive names, keeps selected names outside loaded suggestions, and
  restarts stale actor cursors independently. Full-history suggestions disclose
  their seven-day lookup boundary. Recent lookups share the loaded history page's
  effective date boundaries; custom draft ranges use their entered offsets. Lookup
  date validation is independent of unrelated resource-filter errors. It never
  calls the administration User directory.
- History Next sends a cursor only; Previous restores visited results; Refresh
  creates a fresh search. There are no totals, page-number jumps, persistent results,
  background polling, or focus/reconnect refetches. Old requests consume AbortSignals.
- Invalid/stale cursors expose persistent restart controls. Initial/transient read
  errors, metadata/actor failures, empty results, invalid URLs, and field validation
  have explicit recovery paths. Authorization failures hide evidence.
- Property/global switching clears the Audit URL investigation, including targets,
  selected event, return destination, filters, and limits. Actor/revision/Property
  keys replace the local investigation, discard actor names and traversal, cancel
  obsolete observers, and prevent late data adoption. A new scope starts at the top.

### Ownership and presentation

`features/audit/hooks/use-audit-history.ts` owns transient history/metadata reads;
`features/audit/lib/audit-filters.ts` owns date/input projections. The form, actor
picker, results, and workspace are separate feature components. Shared transport,
schemas, query ownership, PageShell, DataTable, InputField, Popover, badges, and
state components remain in use; no feature boundary exceptions or dependencies were added.

Screenshots were reviewed at 375px and 1440px and with a dark OS preference at
768px. Desktop controls were aligned after review; mobile results stack time,
actor, and outcome in the essential event cell. Unknown identifiers wrap locally,
known outcome badges retain one line, and page overflow checks passed.

The current DESIGN.md explicitly specifies one light theme. A dark OS preference
test confirms that existing light behavior; it is not evidence of an implemented
dark palette. Reduced motion is enabled in the new browser journeys. This is
focused accessibility evidence, not a full WCAG audit or measured contrast audit.

Directly affected old placeholder tests were updated because A2 now issues real
authorized mock reads. They intercept `/api/v1/audit-events`, verify selected scope,
and retain denied-user no-request assertions. This does not close the rest of A4.

### A2 verification

Checks ran from `apps`. The full regression and 18-browser batch ran before a final
small refinement that shares history's effective dates with recent actor lookup.
That final change was then verified by the focused 68-test set, the four Audit
browser journeys, changed-source lint, and a fresh production build/artifact check.

| Command/check | Result |
| --- | --- |
| `yarn test:ci` | 69 files / 749 tests passed; existing React act warnings remain |
| Final focused Audit/administration/context/router/date tests | 5 files / 68 tests passed after the effective-date refinement |
| `yarn check-types:app` | Passed |
| Changed-source ESLint, including affected unit and browser tests | Passed with no errors; two existing Playwright conditional warnings in administration-foundation remained |
| `yarn check-boundaries` | 38 checks passed |
| `yarn build` | Passed; outdated Browserslist data advisory remains |
| `yarn check-production` | Passed, 34 generated files checked |
| Targeted mock Chromium browser journeys | 18 passed across Audit, administration foundation, and remaining surfaces |
| Final `yarn playwright test e2e/audit-history.spec.ts --workers=2 --reporter=list` | All four Audit browser journeys passed after the effective-date refinement |

Browser command:

```powershell
yarn playwright test e2e/audit-history.spec.ts e2e/administration-foundation.spec.ts e2e/remaining-surfaces.spec.ts --workers=2 --reporter=list
```

Final focused unit/integration command:

```powershell
yarn vitest run src/app/__tests__/audit-workflows.test.tsx src/features/audit/lib/audit-filters.test.ts src/app/__tests__/administration-integration.test.tsx src/app/__tests__/router.test.tsx src/app/__tests__/property-context.test.tsx --maxWorkers=1 --minWorkers=1
```

The new Audit integration file covers 15 scenarios, with three additional date/reset
projection tests. Coverage includes explicit Apply/chips/Back, validation focus,
cursor-only history and actor paging, cached Previous, Refresh, both stale-cursor
recovery paths, metadata failure, inactive audit-only actor search, late obsolete
scope responses, authorization loss, exact history/reset, System actor constraints,
offset serialization, invalid URL recovery, and transient/empty outcomes.

Browser checks cover 375/768/1440px, existing light behavior under light/dark system
preferences, reduced-motion preference, no page-level horizontal overflow,
popover focus/return, invalid-date focus, selected actor preservation, and scope reset.
Screenshots remain generated test artifacts under `apps/test-results`.

Repository-wide lint and tooling-type blockers recorded in A0/A1 were not repaired
or presented as passing by A2. No authenticated live, backend/database, production
deployment, or field-masking certification was performed. Those remain separate
release gates. The existing staged A0/A1 index was preserved; A2 edits were not staged.

## A3/A4 implementation — 2026-10-22

### Delivered

- AU-02 now has an on-open, URL-linked detail consumer. The shared Radix sheet
  provides focus containment and Escape; close restores the row or results region.
- Event selection is excluded from list request memoization. Direct-link close
  replaces event selection; list-opened close uses Back. Opening uses router
  history and disables scroll reset. Resource/workflow drilldowns remove incidental
  filters and use full recorded history; actor activity uses seven days.
- Separate change, reason and actor-access redaction flags are rendered explicitly.
  Null, empty string, empty snapshots and minimized markers are not inferred into
  hidden values or current permissions. Technical metadata is collapsed.
- Existing adapter ID/Property checks remain the adoption boundary. Detail 401/403
  hides the investigation. Missing and inaccessible event 404 share one message.
- Property-wide, exact Building/Floor, global User target/actor, and scoped Role
  history links use current authority and validated contextual return destinations.
  Shared Role links require global Audit authority. Existing router draft blockers
  apply to these PageAction links; no bypass was added.
- Current coverage is 46/52 supplied operations with frontend consumers. Six Room
  operations remain pending. No Audit mutation or export was added.

### Evidence and limitations

- `yarn check-types:app`: passed after correcting two new detail-panel typing errors.
- Changed-source ESLint with `--fix`: passed; applied repository import/layout rules.
- `yarn build`: passed (TypeScript and Vite production build); existing outdated
  Browserslist data advisory remains.
- `git diff --check`: passed; Git reports LF/CRLF normalization advisories.
- Source inspection confirmed the existing router `useBlocker` covers new links.
- No tests were added or executed for A3/A4. No browser or live API checks were run.
  A2 results above are historical and do not validate these new interactions.
- A5 now exercises direct event links, Back/Forward, list/scroll retention, focus
  trap/return, mobile layouts, redaction combinations, detail authority loss and
  dirty User/Role editors. A6 must validate authenticated scope and masking.
- Existing staged work was preserved; A3/A4 edits were not staged or committed.

## A5 frontend gates — 2026-10-22

### Additional acceptance coverage

- `audit-workflows.test.tsx`: lazy detail fetch, cursor-page preservation through
  Back/Forward, direct-link close, resource/workflow/actor drilldowns, all eight
  independent redaction-flag combinations, absent/empty/minimized values, escaped
  markup, neutral missing/inaccessible events, authority loss, mismatched event
  identity/Property, and late detail completion after scope navigation.
- `audit-contextual-links.test.tsx`: Property-wide versus exact Building/Floor
  history, return navigation, global User target versus actor activity, local/shared
  Role authority, and retained dirty User/Role drafts behind the existing blocker.
- `audit-history.spec.ts`: four widths (375/768/1024/1440), light rendering under
  both OS preferences, reduced motion, modal keyboard containment/Escape/focus
  return, no list refetch on event selection, workflow investigation, contextual
  Property/Building return, dirty User navigation, and keyboard-only filters,
  actor picker and cursor controls.
- Zoom coverage uses Chromium device metrics matching 200% browser zoom on a
  1440x1000 display: 720x500 CSS pixels at DPR 2. This is zoom-equivalent reflow,
  not a claim that native browser zoom controls were manually operated.

### Repairs made while closing gates

- Fixed two existing nullable-href tooling assertions and 23 existing import/layout
  lint errors. Runtime behavior in those Access/Property/User files is unchanged.
- Disambiguated existing Access primary links from their identical-destination eye
  actions using exact accessible names and retained destination assertions.
- Dialog geometry checks use the document's bounding width to account for the
  stable scrollbar gutter. `clientWidth` still includes the gutter during the
  modal scroll lock and was not a valid substitute for that containing width.
- Fixed a shared notification layout defect: `100vw` included the reserved gutter
  and left only 1px of mobile spacing. The host now sizes against `100%`, retaining
  its intended edge inset. Added a regression class assertion; browser bounds are
  checked after the entrance transition settles.
- Updated the old scope-switch test to close the event modal before interacting
  with the header. A separate pending-detail test covers external scope navigation.
- Early broad browser runs were not accepted: they exposed stale selectors,
  geometry assertions and the notification defect; the first also overlapped
  generator/source changes. Parallel execution additionally exposed an unstable
  shared focus check. A serial focused rerun passed 33 checks. The final settled-
  source full suite passed with one worker. Temporary geometry diagnostics were
  removed.

### Commands and results

Commands run from `apps` on Windows with the installed Node/Yarn toolchain.

| Command | Result |
| --- | --- |
| `yarn check-types` | Passed application and tooling checks |
| `yarn lint` | Passed with 0 errors and 62 existing Playwright lint warnings |
| `yarn check-boundaries` | 38 passed |
| `yarn check-generator` | Passed 9 generated files, destination variants, lint/types, overwrite protection and cleanup |
| `yarn test:ci` | 70 files, 773 tests passed; 264.00 seconds |
| `yarn build` | Passed TypeScript and Vite production build |
| `yarn check-production` | Passed 33 production files |
| `yarn build-storybook` | Passed; manager and preview built |
| `yarn playwright test --config playwright.storybook.config.ts --reporter=list` | Isolated serial retry: 15 passed, 31.0 seconds; an earlier run had a transient missing Storybook module and focus timing failure |
| `yarn playwright test --workers=1 --reporter=list` | 121 passed, 7.6 minutes |

Warnings remain separate from failures: React `act(...)` notices, outdated
Browserslist data, Storybook/Vite advisories and Playwright lint warnings. Mock
browser fonts use the documented fallback-font setup. Hosted CI, deployed output,
production font-network behavior and authenticated backend acceptance are not
certified by these local gates.

## A6 live preflight — blocked, 2026-10-22

- Added `e2e/live/audit.live.spec.ts`: a named preflight plus six read-only
  authenticated journeys. The existing live configuration disables mocks, retains
  certificate validation and saves no credential-bearing traces/videos/screenshots.
- The default-port attempt was blocked because the mock test server already owned
  port 3000. Reran with `BHMS_E2E_PORT=3001` and the same live configuration:
  `yarn playwright test --config playwright.live.config.ts e2e/live/audit.live.spec.ts --reporter=list`.
- Actual result: **1 failed preflight, 6 skipped authenticated journeys**. All 16
  required credential/dataset/fixture variables were absent. Only variable names
  were reported. No authenticated backend request or business mutation occurred.
- Trusted backend certificate/CORS, current live scope/masking, real cursor/date
  boundaries and stale authorization were not verified. No existing accounts were
  provisioned, reset or modified. There are no fixture cleanup mutations to perform.
- The required dataset relationships, environment variable names, rerun command
  and remaining maintainer-controlled cases are documented in
  [live integration setup](../integration/live-integration-testing.md#audit-a6-read-acceptance).
- A6 remains open. A preflight failure and skipped journeys are blocked evidence;
  neither frontend mocks nor configuration inspection substitutes for live acceptance.
