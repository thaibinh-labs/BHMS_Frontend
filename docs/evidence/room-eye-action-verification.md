# Room Quick View eye action

Date: 2026-10-31.

- Room results now expose a single eye icon for Quick View instead of a separate text Quick View button plus a Detail eye link. The icon uses the existing Button, IconHoverUnderline and Tooltip primitives, retaining the accessible Quick View name and position-restoration markers.
- The same icon presentation is used in responsive cards. The table action column is sized to its content and no longer wraps duplicate actions.
- Room-code links still open Room Detail. The existing Quick View callback, URL state, drawer, edit/lifecycle workflows, permissions and query behavior are unchanged. Consumers without a preview callback retain their existing Detail action fallback.
- Updated test field selectors to distinguish the background Room-type filter from modal fields and wait for the editor before typing; no production editor/dirty-form logic was changed.

Verification: 26/26 focused unit/integration tests and 14/14 Chromium scenarios passed. Browser checks cover a single icon-only table action and hover tooltip, Quick View, embedded edits/lifecycle, dirty/history guards, focus return, consecutive creation and Room Detail navigation across 375/768/1024/1440px. Scoped application lint passed; browser assertions retain conditional-check warnings.

Final application/tooling types and production build passed; all 41 architecture checks and whitespace checks passed. Logs are retained under ignored `apps/node_modules/.cache/room-eye-*`. Authenticated live-backend and physical-device acceptance were not run. No backend/API changes, commit or deployment.
