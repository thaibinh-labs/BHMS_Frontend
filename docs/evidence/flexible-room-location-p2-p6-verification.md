# Flexible Room Location and Structure Explorer — P2–P6

Date: 2026-10-30. Frontend implementation completed; authenticated target-runtime acceptance remains open. No commit or deployment was requested.

Scope follows the [approved plan](../implementation/plans/flexible-room-location-structure-explorer-plan.md). The earlier [P0/P1 record](flexible-room-location-p0-p1-verification.md) is historical evidence and remains unchanged.

## Implementation

| Phase | Delivered behavior |
| --- | --- |
| P2 | Canonical Structure URL namespaces, strict legacy aliases, independent Rooms criterion/chip/navigation, atomic dependent transitions, Floor-preserving Structure entry and safe same-Property Detail/Audit returns |
| P3 | Explicit Independent/In Building mode, mode-aware required validation, active parent options, deliberate Floor selection, draft-safe Floor create/cancel and committed-read recovery |
| P4 | Independent section, single-expanded Building explorer, adaptive Floor selector, shared compact Room Detail grid, bounded server reads, isolated pagination/states and contextual creation |
| P5 | Responsive layout, native links/buttons, keyboard focus, pinned off-page selection and bounded actor/revision-scoped focus/scroll restoration |
| P6 | Frontend verification, current documentation migration and Room-specific live harness; authenticated runtime/migration acceptance remains pending |

Structure no longer mounts Building/Floor edit/lifecycle actions or Room Quick View. Existing Detail commands and Rooms Quick View retain their mutation pipelines. Building Detail retains its Floor table/create flow. No endpoint, dependency, backend/database change, permission or global draft store was introduced.

Floor creation preserves one interactive modal: a separate Room dialog suspends its surface while retaining its controller; embedded Quick View reuses the same Sheet. Synchronization failure recovery reads the saved Floor and never repeats POST. Successful Floor creation reveals its known option without selecting it automatically.

Canonical Building/Floor aliases normalize only valid state with replace. Conflicting aliases, malformed IDs, duplicate owned fields, impossible selection and independent/location contradictions show scoped recovery. Building/Floor changes leave unrelated Room filters and independent pagination intact. All Room tiles use native Detail links with accessible location/status descriptions.

## Executed frontend verification

Logs and JSON reports are in ignored `apps/node_modules/.cache/flexible-room-p2-20261030T062932Z`.

| Check | Result |
| --- | --- |
| Focused unit/integration | 55/55 passed in the recorded focused run; additional final cases are included in the full run |
| Final application/tooling types | Passed |
| Full lint plus added live harness lint | Passed, zero errors; 84 existing/current warnings plus two harness warnings for prerequisite skipping and conditional cleanup |
| Architecture boundaries | 41/41 passed |
| Full unit/integration | 1,086/1,086 passed in 99 files, zero skipped tests |
| Final Chromium selection | 48/48 passed, zero retries/skips |
| Production build | Passed |
| Screenshot review | Explorer 375px and 1440px inspected; browser checks also cover 768px and 1024px |
| Documentation links / preservation / whitespace | Passed; 193 relative links across six documents, no deleted baseline files, unchanged HEAD and no diff whitespace errors |

The 48-case browser selection covers Structure, Room browsing/workspace/scope navigation/Quick View, hierarchy and Property workflows, compact modals, validation layout, UI consistency and shared modal regression. Explorer cases exercise lazy descendant reads, more-than-one-page independent and Floor Rooms, independent pagination, Detail return focus/scroll, branch switching, in-place creation and single-modal Floor creation with preserved draft. Existing suites cover read-only hierarchy commands, keyboard interaction, long identifiers, reduced motion and simulated narrow reflow. Simulated reflow is not actual browser zoom or screen-reader acceptance.

Initial browser failures exposed cancellable position restoration, keyed selected-Building remounting and an adaptive selector changing widget during interaction; these were corrected and regression-checked. Later failures were stale test selectors after the approved UI changed. One mock browser run also returned to Login during a lifecycle flow; the full final selection passed without retries or an authentication workaround.

The initial full unit run passed 1,084/1,085 tests, with a five-second timeout in the unrelated Property-role-create return-context test while browser checks ran concurrently. That test was not weakened; the final full suite ran serially after browser/build checks and passed all 1,086 tests, including the final embedded-Floor draft case.

Commands from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn test:ci --reporter=json --outputFile=node_modules/.cache/flexible-room-p2-20261030T062932Z/unit-final.json
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency structure-explorer --workers=2 --reporter=json
yarn build
git diff --check
```

Mock browser checks use isolated port 3107, no existing-server reuse and no automatic retries. Reports are payload-free except synthetic mock screenshots. Existing React `act(...)` warnings and the outdated Browserslist advisory remain.

## Live gate and prepared harness

The latest read-only request to `https://localhost:7296/openapi/v1.json` failed to connect. Required live environment variables were absent in both process and User configuration. The user indicated they will make the local backend and isolated Room dataset available. This is readiness intent, not evidence of a running compatible backend.

The new [Room live suite](../../apps/e2e/live/room-location.live.spec.ts) uses the existing [live configuration](../../apps/playwright.live.config.ts), with mocks off, trusted HTTPS, one worker, no retries and trace/screenshots/video disabled. It is type/lint checked; authenticated journeys have not executed. Only this Room suite should run for this acceptance, avoiding unrelated Access/Audit mutations:

```text
yarn test-e2e-live room-location.live.spec.ts
```

Configure through the existing test environment, never chat:

- `BHMS_E2E_DATASET=preprovisioned`, `BHMS_E2E_OWNER_EMAIL` and `BHMS_E2E_OWNER_PASSWORD`.
- `BHMS_E2E_PROPERTY_ID`, `BHMS_E2E_BUILDING_ID`, `BHMS_E2E_FLOOR_ID` for active, related test parents.
- At least two independent Rooms and one Room on the selected Floor in the isolated Property.
- Optional `BHMS_E2E_API_URL`; default `https://localhost:7296`. `BHMS_E2E_PORT` must have approved backend CORS; default 3000.

The harness checks runtime OpenAPI, server independent counts/pagination, false/omission behavior, paired-write/filter errors, authenticated explorer reads, independent creation, versioned editing and stale-write rejection. It deactivates its uniquely named created Room in cleanup, leaving an inactive test record. It does not delete data. Missing prerequisites fail preflight and skip dependent journeys; skips must not be reported as live acceptance.

Remaining release evidence: deploy the paired-location backend/migration through its owning process; run the harness; verify read-only/unauthorized access, active-parent failure paths, located writes and migration/constraint state against approved isolated data. No local/mock result establishes these facts. Do not release Independent Rooms against an older runtime that ignores `independentOnly`; no client-filtering fallback was added.

## Preservation

Before P2 edits, the entire nonignored 610-file baseline was copied and SHA-256 recorded, with Git status and HEAD. Baseline snapshot: `apps/node_modules/.cache/flexible-room-p2-20261030T062932Z/files` and `manifest.json`.

The scoped audit compared this baseline, including earlier uncommitted work, rather than attributing the entire HEAD diff to this increment: 571 files remained byte-identical, 39 existing files changed within the scoped source/test/documentation set, and 11 files were added. No baseline file was deleted. Package files, live configuration and historical verification records remained unchanged. HEAD remained `18a49bab47bfa5a25908b90082a491f7959c17cb`; no commit was created. The ignored audit report and scoped baseline diff support review independently of pre-existing changes.
