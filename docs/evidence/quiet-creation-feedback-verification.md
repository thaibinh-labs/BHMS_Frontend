# Quiet creation feedback

Date: 2026-10-31. Frontend cleanup of redundant post-create links in Properties and Rooms.

## Cause and changes

The Structure link was rendered by a feature-local `saved` state, populated through the Create Dialog's optional `onCreated` callback. `SavedLink` then rendered `Chi tiết [code]` above the Building collection or alongside Floor controls. This was separate from the mutation notification and cache-invalidation pipeline.

- Removed that state, renderer and callback plumbing from Structure. Normal Building Accordion Detail links and Floor Detail actions remain.
- Removed equivalent successful-create link banners from Building Detail's Floor list and the Rooms list. New items appear only through their existing scoped, filtered/paginated reads.
- Removed the extra newly-created Room link from consecutive creation. Its existing instructions and retained defaults remain.
- Reviewed Property creation: it has no equivalent added success link, so its workflow is unchanged.
- Kept committed-write/read-failure recovery controls, duplicate-submit protection and nested Edit-mode Floor selection guidance. These are recovery or workflow controls rather than redundant normal-success links.

No mutation hooks/controllers, notifications, API contracts, query keys/invalidation, permissions, URL selection logic or automatic navigation were changed. The live test's former success-link navigation now uses the created response identity explicitly; no production redirect was added.

## Verification

- 70/70 focused unit/integration tests passed across Property, Building, Floor and Room workflows, validation, permissions and recovery.
- 40/40 Chromium scenarios passed without retries/skips. New 375px/768px/1440px journeys create a Building, Floor and independent Room, verify refreshed records and retained per-item Detail actions, and assert no extra success links, no URL navigation and unchanged Building/Floor selection.
- Existing browser checks cover filtered/paginated lists, create/edit/lifecycle dialogs, consecutive Room creation and embedded Floor creation.
- Application/tooling type checks passed. Scoped lint passed with zero errors and three existing warnings.
- Production build passed; all 41 architecture boundary checks passed. Whitespace checks passed.

Logs are retained under ignored `apps/node_modules/.cache/quiet-create-*`. Authenticated live-backend acceptance was not run; the live fixture update was type/lint checked only. Existing uncommitted work is retained. No commit or deployment requested.
