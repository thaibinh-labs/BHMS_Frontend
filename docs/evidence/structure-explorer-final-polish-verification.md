# Structure Explorer final polish

Date: 2026-10-30. Frontend implementation of the user's final-polish brief. Existing uncommitted work was preserved. No commit or deployment requested.

## Delivered changes

- Removed the visible `Cấu trúc khu trọ` heading and its action row. Independent Rooms remains a meaningful heading; the Building collection has a semantic heading. Programmatic return focus uses the existing Independent Rooms heading or the named Structure group when content is unavailable.
- Moved Add Building alongside Building search/filter controls, keeping creation contextual and eliminating the otherwise empty header row.
- Both Room grids use the existing shared `CompactRoomGrid`. Each tile has fixed code, type and status regions. Room and Add tiles share width, height, radius, padding, hover and focus geometry. At the default scale, tiles are 160px high with bounded columns up to 144px wide.
- Code remains primary; type uses standard 14px secondary copy, limited to two lines. Status retains the existing semantic Badge. Long code/type values are available through the existing Tooltip on hover or keyboard focus, with complete accessible code/type/status text.
- Blank/missing display types use the existing neutral `Chưa có dữ liệu` wording. This is defensive presentation: the API contract still requires typeLabel, and strict response validation was not relaxed.
- Structure links, filter summaries and action text use standard body/control typography. Shortened the secondary scoped Rooms navigation to the existing `Xem phòng` wording so the Floor action row fits at narrow widths. Shared global typography/components remain unchanged.
- Small complete Floor collections use the existing shared Radix Tabs, with explicit selected indication, hover/focus and manual activation: arrows move focus, Enter/Space or click selects. No Floor is selected automatically. Larger/filtered collections retain the existing searchable selector and progressive loading.
- A successful unfiltered Floor count of zero renders only `Chưa có tầng.` and eligible Add Floor. It renders no Floor selector/filter, Room grid or selection prompt. A filtered miss renders its own message/reset; initial loading/errors never masquerade as an empty Building.
- After the first successful Floor read, the searchable control remains mounted during subsequent remote searches so query-key changes do not discard typing, open state or focus.

Building filters use **Search + Filter Popover**. Search is directly discoverable, while status opens on demand through existing Input/Button/Popover/Select primitives. The status button displays an active value; the clear-filter action stays visible. This avoids the former disclosure step and permanent expanded form controls. The existing feature-level `HierarchyFilters` gained an opt-in compact layout; its default layout remains for other consumers.

Existing location invariants, Property capabilities, contextual dialogs, inactive-parent reasons, notifications, saved-item Detail links, Load More, query families, actor/revision scope, URL aliases, Detail routes, return context, dirty guards, rent precision and concurrency protections remain in place. No backend, database, dependency or global Design System change was made.

## Executed verification

Before editing, 625 nonignored files were copied and SHA-256 recorded under ignored `apps/node_modules/.cache/structure-final-polish-20261030/files` and `manifest.json`. Git status and HEAD were captured separately. The latest prior mock captures and current mobile/tablet/desktop captures were reviewed against [design authority](../DESIGN.md).

| Check | Result |
| --- | --- |
| Fresh baseline | 48/48 Workspace/hierarchy tests passed |
| Focused final-polish suite | 61/61 tests passed across four files |
| Application/tooling types | Passed |
| Full lint | Passed: zero errors, 86 warnings; final narrow adjustments also passed scoped lint |
| Architecture boundaries | 41/41 passed |
| Production build | Final build passed |
| Chromium | 52/52 passed in one final run, zero retries/skips |
| Visual review | Final 375px/768px/1440px captures reviewed; browser coverage also includes 1024px/1920px and simulated narrow reflow |
| Unit/integration | 1,096 distinct cases verified: full serial run 1,095/1,096, then 24/24 affected cases passed after correcting the stale assertion; no skipped tests |
| Documentation links / preservation / whitespace | 192 relative links across five documents resolve; no whitespace errors or deleted baseline files |

The focused suite includes new cases for code/type/status presentation, neutral type fallback and disabled reasons; genuinely empty Buildings for manage/read-only roles; filtered misses with reset; and loading/error recovery without a false empty state. An early focused failure exposed selector unmounting during remote search, which was corrected and rechecked.

The browser additions verify equal Room/Add dimensions across both grid contexts, long code/type access by keyboard Tooltip, all visible Structure action text at least 14px, manual Floor-tab arrow/Enter behavior, true-empty dialog entry/cancel and filtered reset. Existing suites verify creation/edit/lifecycle, Detail Back/Forward, off-page identity, independent append, large hierarchy reads, permissions, modal guards, Quick View and consecutive creation.

The initial 30-case browser pass passed 28 cases. One existing nested-picker Escape check failed during concurrent lint/build work; no shared dialog/picker behavior was changed, and it passed in the final full run. The legacy prepend fixture also assumed its first Room stayed visible after focusing Load Earlier; the taller three-field tiles invalidated that assumption. Its viewport now keeps that origin visible while preserving the same exact focus/scroll assertions. The final 52-case run passed all checks on frozen application source.

The full serial unit run covered 100 files with no skips. Its only failure expected the old `Danh sách phòng` link name after the final scoped label was shortened to `Xem phòng`. The assertion was updated; no application behavior changed. All 24 Workspace/tile cases then passed, including the previously failed assertion. This verifies all 1,096 distinct cases across the full run and focused correction; it is not represented as a second successful full-suite execution. The full-run JSON remains unchanged, with a separate affected-suite correction report.

Reports/logs and retained synthetic screenshots are stored beside the baseline. Earlier [minimal refinement evidence](minimal-structure-refinement-verification.md) and [Flexible Room evidence](flexible-room-location-p2-p6-verification.md) remain historical and unchanged.

Commands from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn build
yarn test:ci --reporter=json --outputFile=node_modules/.cache/structure-final-polish-20261030/unit-final.json
yarn test:ci src/app/__tests__/room-workspace.test.tsx src/features/properties/components/compact-room-grid.test.tsx --reporter=json --outputFile=node_modules/.cache/structure-final-polish-20261030/unit-corrections.json
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency structure-explorer --workers=2 --reporter=json
git diff --check
```

Browsers used isolated port 3109 with mocking and no existing-server reuse or automatic retries. Actual screen-reader, physical-device and native browser-zoom acceptance were not performed; simulated reflow is reported separately. Full-page captures can include fixed-header stitching from the development shell.

## Runtime and preservation boundaries

The final unauthenticated runtime OpenAPI read succeeded and advertises the scoped Room list with `independentOnly`. All six required Room live-test environment variables remain unset. Authenticated isolated-dataset journeys were not executed; runtime schema availability does not establish migration state, authorization or real-database concurrency. The existing live suite only received its removed-heading selector update.

The audit found 608 byte-identical baseline files, 17 existing files changed within scope and two added files (tile presentation tests and this record). No baseline file was deleted, and HEAD remains `18a49bab47bfa5a25908b90082a491f7959c17cb`. Existing query/cache/API contracts, package files, shared Design System primitives, live configuration and historical evidence remain unchanged. No commit was created.
