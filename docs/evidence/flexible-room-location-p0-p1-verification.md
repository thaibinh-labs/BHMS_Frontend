# Flexible Room Location — P0/P1 verification

Date: 2026-10-30. Frontend-only; P0/P1 implementation and automated frontend verification complete. Live release acceptance remains blocked.

Scope: P0 and P1 of the [Flexible Room Location and Structure Explorer plan](../implementation/plans/flexible-room-location-structure-explorer-plan.md). P2–P6 UI/navigation work is not included. No commit or deployment was requested.

## P0 — preserved baseline

The starting checkout contained 71 changed/untracked files, including the earlier uncommitted Room Workspace implementation. HEAD was `18a49bab47bfa5a25908b90082a491f7959c17cb`.

A local snapshot was written before edits to ignored `apps/node_modules/.cache/flexible-room-p0-20261030T040820Z`:

- `manifest.json`: SHA-256 hashes for 606 tracked/non-ignored files.
- `files/`: copies of pre-existing changed/untracked files.
- `tracked.diff`, `status.z`, `head.txt`: starting Git state.
- `vitest-baseline.json` and `.log`: fresh focused baseline.
- `runtime-openapi.json`: read-only snapshot of the configured local runtime.

Fresh baseline: **112/112 tests in 9 files passed**. React `act(...)` warnings were present. The selected tests covered Room contracts/adapters, list scope, Property/Room navigation, query keys, Room workflows, Workspace and quick operations. `git diff --check` also passed with existing line-ending notices.

The existing [Phase 3 record](room-workspace-phase-3-verification.md) reports 1,001 tests and 43 browser scenarios passing before this increment. That record was reconciled with the current source; it is historical evidence, not this increment's execution result.

### Inventory and phase boundaries

- Contract boundary: Room schemas/adapters, field-error mapping, and shared query-key decoding/refresh policies.
- Existing valid fixtures: independent Rooms and paired Building/Floor Rooms across Workspace/quick-operation suites.
- Incompatible fixture: `room-browsing.spec.ts` had a valid-path Building-only Room. It now belongs to a second active Floor, preserving Building-descendant and selected-Floor isolation coverage.
- P2 consumers identified: `room-list-scope`, `property-workspace-search`, Property navigation helpers, Room filter transitions, scope navigator, `ScopeWorkspaceLinks`, and Audit return validation.
- P3 consumers identified: shared `RoomForm`/`useRoomForm`, location controls/options, and existing Floor create dialogs.
- P4 entry point identified: `PropertyStructureWorkspace`; existing Structure tables and inline management remain for that later phase.

### Actual runtime target

`apps/.env` selects `https://localhost:7296`. A read-only GET of `/openapi/v1.json` returned HTTP 200 using the local development certificate bypass. The scoped Room list operation advertises `propertyId`, `buildingId`, `floorId`, `typeLabel`, `status`, `search`, `availableOnly`, `page`, and `pageSize` — **no `independentOnly` parameter**.

The current backend source contract and endpoint include that parameter, so the running backend is behind the inspected source contract. This task did not restart/update the backend, inspect or apply migrations, authenticate against it, or perform live Room writes. The independent-room release gate remains blocked by this observed runtime mismatch; actual migration state is unverified. No client filtering fallback was added.

## P1 — implemented behavior

- Room-local non-empty UUID validation covers route IDs, location IDs, and response identities without changing the shared UUID validator.
- Create/update permit only both-null or both-present locations. Omitted write IDs clear the pair; response IDs remain explicit required nullable fields.
- Mutation/read/list response validation rejects invalid pairs through the existing payload-free `invalid_response` contract error. Invalid list rows are not silently removed.
- Room list input supports optional boolean `independentOnly`. True with either location filter fails before transport. Building-only and Floor-only read filters remain supported.
- The shared transport-independent `normalizeRoomQueryFilters` removes false/undefined independent criteria for both request serialization and Room cache keys. True remains a distinct identity; other criteria retain their semantics.
- Query-key decoding recognizes the new boolean, preserving actor/access revision/Property cancellation and invalidation policies.
- Backend `FloorId` pair errors and `IndependentOnly` filter errors retain their field identities and actionable Vietnamese messages.
- MSW parses booleans explicitly, returns safe generic errors for malformed boolean binding, exposes backend-style field names, and applies independent filtering before count/pagination. Existing ancestor membership/activity checks remain.
- Existing Building-context Room creation is regression-tested to reject a missing Floor without sending POST or losing the draft. Explicit location-mode UI is still P3.

No URL parameter, new filter control, explorer UI, permission, lifecycle command, dependency, or backend/database change is delivered by P1.

## Executed checks

| Check | Result |
| --- | --- |
| P0 focused baseline | Pass: 112 tests / 9 files |
| Initial focused P1 contract/adapter/mock/key tests | Pass: 105 tests / 5 files; later coverage is included in the full run below |
| Application/tooling type checks | Pass on final application/test source |
| Full unit/integration suite | Pass: 1,063/1,063 tests in 98 files; no skipped tests |
| Full lint | Pass: 0 errors, 86 existing warnings; final browsing-test adjustment also passed scoped lint |
| Architecture boundaries | Pass: 41/41 checks |
| Four Room Chromium suites | 18 distinct scenarios passed across initial run and focused correction run; see details below |
| Production build | Pass |
| Documentation links | Pass: 125 relative links across the four changed documentation files |
| Final diff / preservation audit | Pass: no whitespace errors, deletions, unexpected changes or HEAD change; 593 baseline files unchanged |

The initial browser run passed 14/18 scenarios. All four `room-browsing` scenarios failed on an ambiguous generic “View Rooms” link after adding the second Floor: the test queried it before the destination Floor Detail finished rendering. The test now waits for that destination heading. All four affected scenarios then passed at 375/768/1024/1440px. No application navigation behavior was changed for this test correction. Neither run used retries or skipped scenarios; the other 14 scenarios were not needlessly repeated.

The full unit run includes the final additional QueryClient cancellation/invalidation and Building-context form regression tests. It ran against fixed application/unit-test source; the subsequent browser-test correction affects only the E2E file excluded from Vitest. Historical baseline/Phase 3 records remain separate from these results. Toolchain output includes the existing outdated Browserslist dataset advisory; no dependency updates were made.

The preservation audit compared all 606 P0 manifest entries. Exactly 13 existing files changed within the scoped implementation/documentation set; 593 remained byte-identical. Four new files were added (shared Room filter normalization, field-error tests, raw Room mock HTTP tests, and this record). No baseline file was deleted. The P0-to-P1 diff for existing dirty files was reviewed separately from the pre-existing HEAD diff; generated audit/diff reports remain ignored.

Commands are run from `apps`, with generated reports/logs under the ignored snapshot directory:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn test:ci --reporter=json --outputFile=node_modules/.cache/flexible-room-p0-20261030T040820Z/p1-unit-full.json
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation --workers=2 --reporter=json
yarn build
git diff --check
```

Browser execution uses port 3106, API mocking, and `PLAYWRIGHT_JSON_OUTPUT_FILE` for the JSON report. It does not reuse or stop an existing user dev server.

## Verification boundary

Raw HTTP mock tests bypass the frontend adapters and assert independently specified valid/invalid requests, pagination/counts, and backend field names. Adapter tests also reject malformed server responses, including one invalid row among valid rows, without exposing the response. Query tests exercise actual TanStack Query abort/invalidation in addition to policy matching.

These checks establish frontend/mock behavior only. They do not establish live authorization, database migration/constraints, transaction/Audit behavior, concurrency under a real database, deployment, physical-device, screen-reader or actual browser-zoom acceptance. The observed runtime OpenAPI mismatch must be resolved before releasing independent-room browsing.
