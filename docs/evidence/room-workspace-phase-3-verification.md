# Operational Room workspace — Phase 3 verification

Implementation date: 2026-10-29. Completion verification: 2026-10-30.
Frontend-only; no backend, API payload, database or permission-model change.

## Baseline and delivered behavior

Phase 3 extends the existing uncommitted Phase 1–2 implementation. A local pre-change
snapshot of 52 changed/untracked files and their SHA-256 manifest was saved under ignored
`apps/node_modules/.cache/phase3-baseline`. Existing work was retained; no commit or
deployment was requested. The [approved plan](../implementation/plans/room-workspace-phase-3-plan.md)
defines the scope; the [Phase 2 record](room-workspace-verification.md) remains historical evidence.

- Optional native disclosure navigation for Property/Building/Floor scope. Filters remain
  the default. Expansion and selection are separate; only one Floor branch is mounted.
- On-demand 50-item pages, shared with location selectors under the same infinite-query
  shape/key. Explicit Load more and retry preserve previously loaded locations. A selected
  branch resolves separately from loaded pages; inactive locations remain readable.
- A bounded desktop navigation rail; a labelled Sheet below `xl`. No Room nodes, node Room
  counts, complete-tree fetch, direct-only pseudo-scope or full ARIA tree-widget claim.
- `roomPreviewId` is the only new URL parameter. Validation errors stay local. Close uses
  validated in-memory provenance for Back, or removes preview with replace on direct/reloaded
  entry. Tabs and scope transitions remove preview atomically.
- Dedicated Room-code/detail links remain. Quick view has its own explicit accessible
  action in table/cards. Drawer and dedicated detail reuse Room facts and the same scoped
  detail key; mutation entry revalidates authority and refreshes the accepted entity.
- Read, edit and permitted lifecycle modes share one Sheet. Existing RoomForm/controller
  renders embedded; no second form, write pipeline or stacked mutation dialog is introduced.
  Normal drawer dismissal follows modal-discard behavior; browser navigation retains guards.
- List filters, pagination, document/table position and originating-action focus survive
  preview return. Position identity excludes preview; restoration waits for scroll-lock
  release and matching data. Missing originating records focus results.
- Workspace-only **Lưu và tạo tiếp** submits through the existing create pipeline. The normal
  submit stays first in DOM order for Enter. After complete synchronization, a stable dialog
  resets Room identity/code and retains the explicitly described last-saved settings.
- Committed/uncertain writes stay protected. Read/invalidation recovery cannot replay POST;
  continuation starts only after synchronization. Explicitly cleared location stays cleared.
- Exact Int64 rent, unknown occupants, immutable identities, versions, current permissions,
  Audit returns and existing lifecycle commands remain governed by the existing contracts.

## Executed verification

**Phase 3 implementation and automated frontend verification are complete.**
The final checks ran sequentially against the fixed application source on 2026-10-30.

| Check | Result |
| --- | --- |
| Application and tooling type checks | Pass |
| Full repository lint | Pass: 0 errors, 86 warnings |
| Architecture boundaries | Pass: 41 checks |
| Full unit/integration suite | Pass: 1,001/1,001 tests |
| Combined Chromium browser suite | Pass: 43/43 scenarios; no skips or retries |
| Production build | Pass |
| `git diff --check` | Pass |
| Local documentation links | Pass |

Commands were run from `apps`: `yarn check-types`, `yarn lint`,
`yarn check-boundaries`, `yarn test:ci`, and `yarn build`. Browser execution used:

```text
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency --workers=2 --reporter=json
```

Final reports use the ignored `phase3-final-*` prefix. The build/test toolchain reports
an outdated Browserslist dataset advisory; dependency updates are outside this change.
The backend checkout and dependency manifests were not changed. Work remains uncommitted
and undeployed.

The final combined Chromium run passed **43/43 scenarios**, with no skipped, unexpected
or retried/flaky scenarios. It covers all ten requested suites at 375/768/1024/1440px,
plus the existing zoom-equivalent fixtures. The run was made with source held fixed.

Consecutive-create focus is now applied in the layout effect after the next draft's
fields are re-enabled. Explicit dirty-drawer dismissal releases the editor before
native history traversal; browser Back itself still uses the existing navigation guard.

Focused coverage includes direct/invalid preview URLs, safe Audit returns, pending text
and IME transitions, late detail responses, read-only/occupied Rooms, version conflicts,
consecutive creation, explicitly cleared location, duplicate-click protection, uncertain
write responses and committed-read recovery. Native-browser coverage verifies dirty
drawer dismissal separately from browser Back, because native history traversal is
asynchronous and is not reproduced by a memory router alone.

The existing malformed Property-create workflow test now drains delayed dialog focus
restoration during teardown. This prevents the previous test's focus callback from
stealing typed input on the next page. It asserts the entered values, POST count,
error-feedback emission and submission lock; it no longer relies on a transient toast's
visible lifetime. The IME URL assertion uses literal encoded text rather than an
unescaped regular expression. No Property mutation or date-picker production behavior
was changed to address these test failures.

## Evidence boundaries

Browser and integration fixtures use MSW/development authentication. They do not establish
live backend authorization, transaction/Audit persistence, deployment, physical-device,
actual browser-zoom or screen-reader acceptance. Existing zoom-equivalent browser fixtures
exercise reflow; they are not reported as an actual browser-zoom/assistive-technology run.
Authenticated/live release acceptance remains separate under the integration plan's R6/R7 gates.

No Board/Grid, bulk mutation, saved view, node/status aggregate, tenant/contract integration,
cross-Property Room discovery or ordering change is delivered. Expansion/editor mode is local;
reload opens a read preview and exact scroll across reload is not promised.

Generated reports and screenshots remain in ignored `apps/node_modules/.cache/phase3-*`
and `apps/test-results`. This record captures durable scope/results without checking in
generated logs or fixture screenshots.
