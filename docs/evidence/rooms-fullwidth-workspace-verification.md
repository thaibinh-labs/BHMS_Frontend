# Full-width Rooms workspace refinement

Date: 2026-10-30. Frontend refinement of the `Tất cả phòng` tab.

- Removed the workspace location toggle, desktop tree/sidebar, mobile location Sheet and their open/selection/media state. Property scope, Building/Floor dropdowns and scoped destination links remain. Structure Explorer is unchanged.
- Kept the existing server-backed filter controls in a responsive four-column desktop, two-column tablet and one-column mobile grid. Advanced Filters default to collapsed and contain exact Room type, available-only and independent-only controls.
- Applied filters use content-sized, wrapping shared Buttons with individual removal. Clear All sits in the same row; the entire row disappears without criteria. There is no separate clear-location button.
- Clear All reuses the existing filter hook's reset path. It cancels pending/IME drafts and clears Room criteria, location and page atomically while preserving page size, Property identity, return context and Structure URL state. Existing Independent Only versus Building/Floor transitions remain unchanged.
- Removed the workspace location breadcrumb. One result count sits above the results; pagination retains its controls and current-page metadata without repeating the record total. The existing responsive Room table/cards, Quick View, Create and pagination handlers remain.
- The shared searchable select gained an optional `reserveErrorSpace` setting matching the existing InputField convention. Only workspace filters opt out of empty validation rows; forms retain their default reserved feedback space, and actual errors still render.
- Local filter actions retain keyboard focus when returning to a cached filter URL. The existing position hook still restores saved table position for Back/Forward, explicit Detail returns and Quick View close. Clearing the final chip or all chips focuses the Room search field.

## Verification

- 64/64 focused unit/integration cases passed across filter transitions, position-cache isolation, shared searchable-select interactions, Room workspace, Quick View and Room workflows.
- Responsive browser verification covers 375px, 768px and 1440px; dropdown hierarchy pages remain bounded at 50 records, with explicit loading of later choices. Checks include chip sizing, default-collapsed advanced controls, Independent Only transitions, clear-all focus and Back/Forward.
- Final combined Chromium run: 31/31 scenarios passed, with no retries/skips. Captures at 375px, 768px and 1440px were reviewed after the empty-feedback spacing and duplicate-count corrections.
- Application/tooling types and production build passed. All 41 architecture boundary checks passed. Scoped lint passed with zero errors and two responsive-test warnings. Whitespace checks passed.

Reports and captures are retained under ignored `apps/node_modules/.cache/rooms-fullwidth-*`. Initial new browser assertions were corrected for the fixture's existing status filter and asynchronous controlled-checkbox updates. Browser checks also exposed and verified the local-clear versus cached-position focus interaction. Existing Room/Structure browser scenarios passed before the final combined run.

No backend, Room API contract/client, authorization model, mutation controller, query-key family or dependency changes. Authenticated live-backend, physical-device and screen-reader acceptance were not performed. No commit or deployment requested.
