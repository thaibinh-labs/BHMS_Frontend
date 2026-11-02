# Always-visible Room filters

Date: 2026-10-31.

- Removed the available-only checkbox and Advanced Filters disclosure/open state from the Rooms toolbar.
- Code, status, Building, Floor and exact Room type now render directly in that order. Desktop uses five grid tracks, with code/type weighted wider; tablet/mobile wrap using the existing responsive grid and shared controls.
- Independent Only remains directly visible. Existing available-only URLs still filter on the server and display a removable chip, preserving deep-link compatibility without restoring the removed checkbox.
- Filter hooks, debounce/IME handling, Building-to-Floor dependencies, query keys/invalidation, chips, clearing, pagination, permissions and Room workflows are unchanged.

Verification: 50/50 focused unit/integration tests and 17/17 Chromium scenarios passed. Browser checks verify five aligned inputs at 1440px, visible controls and no page overflow at 375px/768px, exact Room-type filtering/removal, location paging, Independent Only, chips, history, creation and Quick View. All three responsive captures were reviewed. Types passed; scoped lint has zero errors and two responsive-test warnings.

Production build and all 41 architecture checks passed; whitespace checks passed. Logs are under ignored `apps/node_modules/.cache/five-filter-*`. Authenticated live-backend, physical-device and screen-reader acceptance were not performed. No backend/API changes, commit or deployment.
