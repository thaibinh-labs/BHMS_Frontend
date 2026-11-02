# Minimal Structure Explorer refinement

Date: 2026-10-30. Frontend implementation and verification complete for the [refinement plan](../implementation/plans/minimal-visual-structure-explorer-refinement-plan.md), authorized after analysis. Authenticated live/manual acceptance remains separate. No commit or deployment requested.

## Delivered behavior

- Independent Rooms and Floor Rooms share compact native Detail tiles and a matching dashed Add tile. Tiles use bounded widths and actual available grid space; Add does not consume a server record slot.
- Building sections use a quiet separator. Floor selection uses underlined native buttons for a complete small set, or a searchable remote selector for larger/filtered sets. Add Floor, Floor Detail and scoped Rooms navigation share that navigation area.
- Repeated visible Floor/Room headings, ordinary descriptions, numeric ranges, count footers, numbered pagination and duplicate external Room-create buttons are removed from Structure. Semantic section names and inactive-parent reasons remain.
- Explicit Load More uses 20-record requests and appends results. Building/Floor/Room collections have distinct infinite-query keys, with canonical resource mapping for existing Property cancellation and hierarchy refresh policies. Ordinary list and form-selector caches keep their existing shapes.
- Valid legacy page/size URLs become one bounded anchor window, with explicit progressive loading of earlier records. Loading does not add history entries. Cached return preserves appended pages and origin focus/scroll; reload or expired-cache return preserves URL scope/anchor, with bounded reads.
- Incremental transient failures retain validated tiles and retry the failed page. Stable IDs prevent duplicate display. Authorization loss hides cached protected Rooms. Empty later pages stop progression.
- Existing dialogs, paired locations, permission checks, dirty guards, concurrency protections, rent precision, Floor-create draft handoff and Rooms Quick View remain. Existing command notifications own success; a compact contextual saved-item Detail link replaces the duplicate success banner.
- Structure alone uses fluid PageShell width; Rooms/Information keep their existing width policy.

No backend/database, dependency, permission-model or global notification API changes were made.

## Baseline and execution

Before editing, 622 nonignored files were copied and SHA-256 recorded in ignored `apps/node_modules/.cache/minimal-structure-20261030/files` and `manifest.json`, with Git status and HEAD. This includes earlier uncommitted work. A fresh 70-test focused baseline passed before the refinement.

| Check | Result |
| --- | --- |
| Focused query/navigation/workspace/hierarchy checks | 104 distinct cases passed across focused and correction runs |
| Application/tooling types | Passed |
| Full lint | Passed: zero errors, 86 warnings; final E2E adjustments checked separately |
| Architecture boundaries | 41/41 passed |
| Production build | Passed |
| Full unit/integration | 1,090/1,090 passed in 99 files; zero skipped tests; final serial run completed in 339 seconds |
| Final Chromium selection | 50 distinct scenarios passed across the full run and four focused corrections; no retries/skips |
| Visual inspection | Final 375px/1440px/1920px captures reviewed; browser coverage also includes 768px/1024px |
| Documentation links / preservation / whitespace | 201 relative links across six changed documents resolve; final preservation audit recorded below |

Reports/logs are stored beside the baseline in the ignored cache directory. Earlier [P2–P6 results](flexible-room-location-p2-p6-verification.md) remain historical, separate from this increment.

Initial checks found stale page/heading/link expectations, asynchronous selection before a remote search response settled, and development query-tool overlay interception of short Detail links. Tests now wait for the searched response/focus and exercise keyboard activation for those Detail checks, without forced clicks or an application authentication workaround. One concurrent focused run timed out in the existing edit/lifecycle flow; the affected complete Workspace suite subsequently passed. The final full unit run was serial, after browser work, and passed all 1,090 tests.

The final 50-case browser run passed 46 cases. The three Property-create cases still expected the previous empty-state punctuation; the legacy prepend case requested exact pixel preservation when document scroll clamping made it impossible. The latter fixture now includes additional ordinary Buildings so the document can actually scroll by the inserted height. All four corrected cases then passed together. No production code changed between these two final runs. The prepend test still requires the same origin focus, retained records and exact visible position under that scrollable condition.

## Acceptance covered

Unit/integration cases cover append isolation, 20-item requests, 41-record progression, duplicate overlap, retry after a later-page error, legacy page-size offset mapping, bounded prepend and hiding cached Rooms after a later 403. Real QueryClient tests cover infinite/list shape isolation, abort, actor/revision/Property matching and mutation invalidation.

Browser checks cover 375/768/1024/1440px, an additional 1920px hierarchy/keyboard case, the last-load focus target, larger searchable Floor collections, explicit Building loading, legacy prepend scroll, Detail Back/Forward, contextual creation and preserved Room-to-Floor draft/focus. Existing hierarchy, modal, read-only and Rooms/Quick View suites retain their workflow checks.

Commands from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn test:ci --reporter=json --outputFile=node_modules/.cache/minimal-structure-20261030/unit-final.json
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency structure-explorer --workers=2 --reporter=json
yarn build
git diff --check
```

Browser runs use isolated port 3108, mocks, no server reuse and no automatic retries. Full-page captures can include the development shell's fixed-header stitching; they are not floor-plan artifacts. Actual browser zoom and screen-reader acceptance are separate from simulated narrow reflow.

The baseline audit is scoped to this increment, not the entire pre-existing Git diff: 599 files remained byte-identical, 23 existing files changed within scope, and three files were added. No baseline file was deleted. Package files, the live configuration and prior verification records remained unchanged. HEAD remains `18a49bab47bfa5a25908b90082a491f7959c17cb`; no commit was created. The ignored manifest, preservation report and scoped diff provide comparison against the preserved dirty baseline.

## Live and consistency boundaries

A read-only request to `https://localhost:7296/openapi/v1.json` timed out during this increment. The six required Room live-test variables were absent in process and User configuration. The prepared Room live suite has its changed saved-item selector updated, but authenticated journeys did not run. Backend completion stated in the brief does not establish runtime/migration acceptance.

Offset pagination can shift under concurrent external writes; deduplication and revalidation are not a backend snapshot guarantee. Retained pages are not silently evicted to limit the visible grid. Cache expiry/reload does not guarantee previous appended depth or exact pixel restoration. No client filtering substitutes for `independentOnly`.
