# Room Create modal refinement

Date: 2026-10-30. Incremental frontend refinement; no backend, API contract, validation schema, permission model or mutation/controller changes.

- Structure no longer stores/renders a saved Room Detail link after creation. Existing cache synchronization and notifications remain responsible for updating the grid and reporting success. Building/Floor saved links and the separate Rooms-tab consecutive-create workflow remain unchanged.
- The existing Room Create dialog uses a 1024px desktop maximum; other hierarchy dialogs retain their 768px default. Mobile remains a single column with the shared scrolling body and accessible footer.
- Fields pair code/type, area/rent and capacity/status before the location section. Grid row gaps are reduced using existing spacing tokens. All fields, errors, location modes and contextual defaults remain.
- Removed embedded Floor creation from Room Create mode. Missing active Floors retain concise guidance and normal validation; Floor creation remains available in Structure/Building management. Existing embedded Edit-mode Floor creation remains available and has its own browser regression check.
- Repeated browser checks exposed an existing picker-opening Escape race. An optional Escape callback is forwarded through the existing Dialog wrappers. Only Room forms opt into preventing parent dismissal when Escape targets an expanded searchable input; the input still closes its picker. Other callers retain their default dismissal behavior.

Verification:

- Application/tooling types passed.
- Scoped lint passed with zero errors and six warnings: five in responsive browser assertions and the existing Room-form effect dependency warning.
- 33/33 focused unit/integration tests passed, including default Dialog dismissal/focus, Room creation, permissions, validation, exact rent, stale writes and lifecycle handling.
- Responsive captures at 375px, 768px and 1440px reviewed, including validation errors and reachable footer controls.
- 28/28 Chromium scenarios passed in the final run, with no retries, including Room browsing/creation, Quick View editing, retained Edit-mode Floor creation, consecutive creation, Structure contextual creation and all requested responsive widths.
- Production build passed; all 41 architecture boundary checks passed. Whitespace checks passed.

Logs and captures are retained under ignored `apps/node_modules/.cache/room-modal-*`. Two initial browser runs passed 26/27 cases and exposed the picker Escape race at different widths; the final run follows the Room-specific guard. Authenticated live-backend, physical-device and screen-reader acceptance were not performed. No commit or deployment requested.
