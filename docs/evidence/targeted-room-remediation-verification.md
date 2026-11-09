# Targeted Room remediation — verification record

Date: 2026-10-31. Input: [Independent review](../archive/BHMS_INDEPENDENT_CODE_REVIEW.md). Frontend HEAD at start: `18a49bab47bfa5a25908b90082a491f7959c17cb`; substantial pre-existing tracked/untracked work was preserved. The inventory and independent review remain historical snapshots and were not rewritten to imply they reviewed these fixes.

Latest verification pass: **2026-11-01**, recorded at the end of this document. The dated results below describe the original implementation pass unless explicitly stated otherwise.

## Outcome

D01–D04 are addressed. C02 is resolved through a named refresh predicate. C03/C04 received reproducible failure tests and narrowly scoped fixes. UI composition, Backend/API contracts, shared lossless transport, query factories, restoration hooks, version checks and the Design System were retained.

Local browser acceptance: **31 Chromium scenarios passed**, including 375px, 768px and 1440px coverage. **Release acceptance remains open** until the real Backend, isolated dataset and live-test environment are available. A mock-browser pass is not Backend contract or migration evidence.

## Files changed in this remediation

Paths below are relative to repository root. These are this task's changes, not the much larger existing baseline-to-workspace diff.

| File | Purpose |
|---|---|
| `apps/src/lib/query-keys.ts` | Add `roomRefreshPolicy` using named resource/actor-revision policies; query factories are unchanged. |
| `apps/src/features/properties/hooks/use-property-command.ts` | Reuse that policy for Room commands and expose the existing refresh operation without automatically issuing success feedback. Other hierarchy commands retain their existing policy. |
| `apps/src/features/properties/hooks/use-room-form.ts` | Refresh affected data after committed writes even when detail reload fails; remove manual tuple decoding; adopt numeric semantic projection; reject obsolete async write/completion continuations. |
| `apps/src/features/properties/hooks/use-hierarchy-location-pages.ts` | Stop forward pagination after a successful empty page. |
| `apps/src/features/properties/hooks/use-room-locations.ts` | Hide cached options and pinned labels for 401/403/404; retain transient-error choices. |
| `apps/src/features/properties/lib/room-validation.ts` | Feature-local `projectRoomNumbers`, preserving exact Int64 and invalid draft text. |
| `apps/src/features/properties/hooks/use-room-form.test.tsx` — new | Commit/detail-failure, refresh feedback, semantic no-op and async identity regression tests. |
| `apps/src/features/properties/hooks/use-room-locations.test.tsx` — new | Empty-page termination, same-page retry, deduplication, remote search reset, selected-item pinning and cached Building/Floor authorization-loss cases. |
| `apps/src/features/properties/lib/room-validation.test.ts` | Numeric projection equivalence and invalid-value preservation. |
| `apps/e2e/room-workspace.spec.ts` | Remove the confirmed extra final blank line only. |
| `apps/e2e/structure-explorer.spec.ts` | Scope three embedded-editor locators to the dialog after a fresh browser run reproduced background-filter ambiguity. No UI change. |
| `docs/evidence/targeted-room-remediation-verification.md` | This record. |

## Findings: before and after

### D01 / C02 — known committed writes and cache ownership

Before: a successful Room mutation followed by a failed Detail GET invalidated only Room Detail. Normal/Structure lists and Audit events could remain current in cache. The success branch separately decoded Audit query tuple positions.

After:

- `roomRefreshPolicy` composes the existing hierarchy policy with current-actor/current-revision Property and global Audit event-history reads. Other Property histories, actors, revisions and immutable Audit detail reads remain excluded.
- Both the successful verification path and failed-detail path refresh through the existing command coordinator. Failure to reload enriched detail no longer prevents affected invalidation.
- Mutation-owned refresh still uses all-settled coordination and query-feedback ownership. Failed detail produces one committed warning; failed owned refetches do not add individual error notifications.
- Committed state and saved identity remain. Explicit recovery retries reads/refresh, never the original mutation; callbacks/navigation still require verified completion.

Regression cases cover create, update and lifecycle with a failed Detail GET; affected normal/Structure/Property/global Audit keys; unrelated-cache exclusion; committed replay blocking; recovery; exactly-once continuation in the tested recovery path; and a failing active refresh with one warning.

### D02 — terminal location pages

Before: a stale nonzero total could keep advancing Load More after successful empty pages.

After: `last.items.length > 0` is required to advance. Previously loaded choices remain. Server page size stays 50; Structure Room page size stays 20. Retry, overlap deduplication, selected-detail pinning and search reset remain unchanged and are tested.

### D03 — semantic dirty detection

Before: raw numeric text differences could enable an update whose parsed payload was unchanged.

After: valid rent is trimmed as a string, valid capacity is projected to its bounded integer value, and valid area decimal strings drop insignificant trailing fractional zeros. Empty area projects to null. Invalid text remains raw so it remains dirty and receives validation errors. Rent is never converted to JavaScript `Number`; `9223372036854775807` remains exact. Shared form-change infrastructure was not modified.

Tests verify equivalent rent whitespace, capacity `02` versus `2`, area `20.0` versus `20.00`, true changes via existing edit tests, and invalid input. Equivalent edits produce no authority or update request.

### D04 — formatting

Removed the extra final blank line in the identified E2E file. Only touched source/test files were passed through Prettier; the repository was not mass-formatted.

### C03 — cached location authorization loss

The corrected asynchronous tests reproduced cached/pinned Building choices after a later-page 401/403/404 when the blocking projection was absent. The fix hides those options, prevents Load More and hides pinned detail labels. It keeps the selected identity in form/URL state rather than silently changing location. Both Building and Floor cases are covered. A 503 still retains loaded options and retries the same page.

This confirms a frontend stale-presentation problem; it does not establish a successful server authorization bypass. Backend enforcement is unchanged.

### C04 — async session/scope changes

Tests initially failed for actor, Property and revision switches during a deferred ancestor read: the old create was still sent. Room Form now checks its captured identity/mounted lifetime after fresh authority and immediately before mutation. An obsolete continuation is rejected through the existing command failure path.

When a known committed mutation's detail reload completes under an obsolete identity, its captured cache scope is still refreshed, but obsolete detail data is not seeded and completion callbacks/navigation do not run. Recovery is bound to the saved identity. Tests cover all three identity transitions during authority, ancestor and saved-detail loading, and verify no replay after the committed case.

These UI continuation guards do not replace server authorization, concurrency enforcement or transactional behavior. Once a POST is sent, an identity change cannot retroactively undo its server outcome.

## Executed checks

Commands ran from `apps`, with the repository's installed dependencies. No dependency installation, Git staging/commit, Backend source edit, database mutation or deployment was performed by this task.

| Check | Actual result |
|---|---|
| Focused Room Form + location + validation suites | **31 passed**, 3 files. |
| Existing Room workspace / quick operations / workflows / query-key suites | **93 passed**, 4 files. |
| `yarn check-types` | **Passed**, application and tooling checks; final repeat recorded below. |
| `yarn check-boundaries` | **41 passed**. |
| `yarn lint` | **Passed**, 0 errors; application has 1 existing warning and tooling has 98 existing warnings. |
| `yarn test:ci` | **102 files / 1,135 tests passed**, exit 0, 342.66 seconds on the final run. |
| `yarn build` | **Passed**; final repeat recorded below. |
| `yarn check-production` | **Passed**, 42 production files; final repeat recorded below. |
| Related Playwright scenarios | **31 passed**, Chromium, 107.58 seconds on the final run. |
| `git diff --check` | **Passed**; Git emitted line-ending advisory warnings, no whitespace errors. |
| Live Room acceptance | **Blocked**: prerequisite test failed for missing environment variables; 2 authenticated scenarios skipped. |

Final types/build/artifact repeat: **all passed** after correcting the test helper. `check-types` completed both application/tooling checks; build completed; production-artifact verification inspected 42 files. Final full lint also exited zero, with the same existing warning counts.

The first full lint attempt caught import ordering/test helper naming in new code; these were corrected before the successful run. The first browser run had 30 passes and one failure because a page-wide Room Type locator targeted a background filter before the embedded editor loaded. Scoping the test to the dialog resolved it; the full 31-scenario selection then passed. These are actual corrected verification failures, not hidden pass claims.

Renaming a new test helper for lint initially left two stale `hook` references. The subsequent type check caught both, and the initial full unit run reported 1 failed file / 8 failed cases from that helper (101 files / 1,127 cases passed). Those references were corrected; the 31-case focused suite passed again, and the final full result above records the complete rerun. This was a test-code mistake introduced and corrected during remediation, not a product regression.

Browser command:

```powershell
yarn test-e2e e2e/room-workspace.spec.ts e2e/room-quick-operations.spec.ts e2e/structure-explorer.spec.ts e2e/room-browsing.spec.ts e2e/quiet-hierarchy-create.spec.ts --workers=2 --reporter=line
```

The selection covers Room return/scroll state, preview/edit/lifecycle, consecutive creation, quiet creation, multiple Buildings/Floors, contextual forms, Load More, keyboard interactions and responsive layouts. Existing React `act(...)` and framework/tool notices are not treated as product failures or proof of a new regression.

## Live Backend gate — unresolved

The trusted HTTPS runtime OpenAPI at `https://localhost:7296/openapi/v1.json` was unreachable at the checked times; a later local TCP check also found no listener on port 7296. Both process and user environment sources were checked for the existing live-test variables without printing their values. Required names were still missing:

```text
BHMS_E2E_DATASET
BHMS_E2E_OWNER_EMAIL
BHMS_E2E_OWNER_PASSWORD
BHMS_E2E_PROPERTY_ID
BHMS_E2E_BUILDING_ID
BHMS_E2E_FLOOR_ID
```

The user indicated that the local Backend/isolated dataset would be enabled. The live runner was attempted on frontend port 3011 to avoid the mock-browser server. It failed its prerequisite assertion and skipped both authenticated mutation scenarios. No real Backend mutation was attempted and no secret value was read from environment files or included here.

Before release, the existing live suite must pass against the authorized preprovisioned dataset. Also obtain explicit applied-migration/database evidence for `20261030032622_RequirePairedRoomLocation`, including the handling of any existing Building-only rows. Source presence alone does not prove the constraint is applied. Verify actual `independentOnly` filtering and quoted numeric write acceptance/full Int64 response parsing. Do not claim these gates passed from local mocks, compilation, static migration inspection or skipped tests.

## Deliberately deferred

- C05 dead sidebar/interface cleanup and C06 Floor/Building typing cleanup: no removal or abstraction redesign.
- C07 URL/branch budget changes and restoration consolidation: no evidence-driven need established in this slice.
- C08 broader architecture-document reconciliation: historical review/inventory and existing general guides were retained.
- Existing warning cleanup, UI redesign, component extraction by size, switching form libraries, replacing the command coordinator and Backend authorization changes: outside scope.

The remaining release issue is live contract/migration acceptance, not a claim that local remediation is deployed or production-ready.

## Revalidation — 2026-11-01

The repeated remediation request was checked against the current checkout. All six production-file changes, five test-file changes and regression cases from the original remediation were already present. No additional production or test edits were necessary; this pass updates only this evidence record. The existing source changes remain available for review in the working tree.

Source inspection reconfirmed named Room/Audit refresh ownership, empty-page termination, exact numeric dirty projection, cached-option blocking and async identity guards. The separate Backend source still contains the paired-location migration, `independentOnly` endpoint parameter and `long` rental fields. This is source evidence, not an applied-database or runtime wire-contract result.

| Check rerun on this pass | Result |
|---|---|
| Focused remediation tests | **31 passed**, 3 files. |
| `yarn check-types` | **Passed**, application and tooling. |
| `yarn check-boundaries` | **41 passed**. |
| `yarn lint` | **Passed**, 0 errors; existing application/tooling warnings retained. |
| `yarn test:ci` | **102 files / 1,135 tests passed**, exit 0; 378.84 seconds. |
| `yarn build` | **Passed**. |
| `yarn check-production` | **Passed**, 42 files. |
| Related Playwright selection | **31 passed**, Chromium; final command completed in 126.64 seconds, including 375px/768px/1440px coverage. |
| Live suite | **Blocked**: 1 prerequisite failure, 2 authenticated scenarios skipped. |
| `git diff --check` | **Passed**; index remains unchanged and HEAD remains `18a49ba`. |

The same 31-scenario browser selection was rerun with frontend port 3012; live prerequisites were checked separately on frontend port 3013. No product/API/config changes were made to accommodate the verification ports.

All six required live fixture variables remain missing from the checked process/user environment, and no Backend listener was found on local port 7296. Consequently, applied paired-location migration status, actual `independentOnly` behavior and numeric wire acceptance remain unverified release gates. The live prerequisite failure must not be reported as a successful Backend test.

The original file inventory, before/after explanations, regression-test descriptions and deferred optional work above still apply. No cleanup, dependency changes, UI redesign, Backend modification or architecture rewrite was introduced by this verification pass.

A hash comparison of all 639 tracked/untracked files present at the start of this pass found only this evidence document changed, with no newly added files. Generated ignored build/test outputs are outside that source-file comparison.
