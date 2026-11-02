# Phase 3 implementation plan — Navigation and quick Room operations

- Date: 2026-10-29.
- Status: **Implementation and automated frontend verification complete, 2026-10-30; see the [Phase 3 verification record](../../evidence/room-workspace-phase-3-verification.md) for executed checks and separate live/manual acceptance limits.**
- Baseline: the current Phase 1–2 working tree, including its uncommitted changes.
- Scope: frontend only; React 18, React Router 7, TanStack Query 5, current tokens and Vietnamese product copy.
- Objective: select a location, inspect/edit a Room, and create successive Rooms without leaving the operational workspace.

## 1. Verified baseline and entry gate

Source inspection confirms these foundations:

| Current implementation | Consequence for Phase 3 |
| --- | --- |
| [RoomWorkspace](../../../apps/src/features/properties/components/room-list-section.tsx) owns filters, the Room query and contextual creation | Extend this owner; do not introduce a second Room directory/controller |
| [RoomResults](../../../apps/src/features/properties/components/room-results.tsx) uses dedicated-detail links in table/cards | Preserve these links; add a distinct quick-view action |
| [RoomDetail](../../../apps/src/features/properties/components/room-pages.tsx) contains Room facts and fresh-read entry to edit/lifecycle dialogs | Extract reusable facts and editor-entry behavior for both surfaces |
| [RoomForm/useRoomForm](../../../apps/src/features/properties/hooks/use-room-form.ts) supports workspace completion and committed-write/read recovery | Extend presentation and completion intent; retain this mutation pipeline |
| [useRoomLocations](../../../apps/src/features/properties/hooks/use-room-locations.ts) provides 50-item infinite pages and separate selected-entity reads | Reuse the page loader for hierarchy navigation; do not preload every branch |
| [Sheet](../../../apps/src/components/ui/sheet/sheet.tsx) is built on Radix Dialog | Reuse its modal/focus primitives; no new drawer package |
| [FormDrawer](../../../apps/src/components/ui/form/form-drawer.tsx) owns trigger/local-open state and success dismissal | Its ownership does not fit a URL-driven Room preview; use Sheet directly |
| Building/Floor list contracts contain entity facts and paginated `totalCount` | No Room counts or complete hierarchy are supplied for navigation nodes |
| [useRoomPosition](../../../apps/src/features/properties/hooks/use-room-position.ts) normalizes the entire current search string | Preview state must be excluded from the background-list position identity |
| [useRoomFilters](../../../apps/src/features/properties/hooks/use-room-filters.ts) observes location changes for draft/debounce cancellation | Coordinate preview transitions with drafts; an independent URL writer can lose pending text |

The [Phase 1–2 verification record](../../evidence/room-workspace-verification.md) records local/mock checks. Those checks were not rerun during this planning task. They do not establish authenticated backend or production acceptance.

Before implementation, identify and review the Phase 2 baseline revision/snapshot, preserve unrelated work, and close any blocking Phase 2 frontend regressions. Phase 3 must not be used to bypass the outstanding R6/R7 live/release gates in the [integration plan](room-api-integration-plan.md).

## 2. Recommended scope and product decisions

### Included

1. Optional hierarchy navigator for the current Property, Buildings and Floors.
2. URL-addressable quick Room detail drawer.
3. Edit and permitted lifecycle commands inside that same drawer, using the existing form/controller.
4. Workspace-only **Lưu và tạo tiếp** (Save & add another).
5. History, draft, focus, scroll, authority and failure-recovery integration for these additions.

### Excluded

Room Board/Grid, bulk mutation, saved views, tenant lookup, cross-Property Room discovery, occupancy/contract integration, status aggregates, node Room counts, drag/drop ordering, direct-only/unassigned filters, next/previous Room browsing, and a new global workspace store.

Keep Table/cards, existing filters and Structure management. Structure remains the place to create/configure Buildings and Floors; navigation nodes do not acquire mutation menus.

### Navigation choice

Keep Phase 2 filters as the default. Add a collapsible **Vị trí** navigator with a tree-shaped visual hierarchy. Implement it initially as native disclosure navigation: labelled `nav`, nested lists, expansion buttons and scope links. Do not claim `role="tree"` or introduce a partial ARIA Tree View keyboard model.

This supports keyboard navigation through native Tab/Shift+Tab and Enter/Space, without adding a tree library or managing roving focus through paginated loading/error controls. A full APG tree widget is a separate option if user testing demonstrates a need for arrow-key traversal. [W3C disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/) and the [APG Tree View pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) describe these distinct interaction models.

These defaults were accepted by the subsequent request to implement this plan.

## 3. Screen and interaction architecture

```text
Property name/code · status
[Tất cả phòng] [Theo cấu trúc] [Thông tin]

[Vị trí: show/hide]                 Selected location          [Tạo phòng]
┌ Optional navigator ──┐  ┌ Existing RoomWorkspace ─────────────────────┐
│ All Rooms           │  │ Search · status · Building · Floor         │
│ ▸ Building A        │  │ Advanced criteria · applied criteria       │
│ ▾ Building B        │  │ N phòng phù hợp                            │
│   Floor 1           │  │ Table/cards                                │
│   Floor 2           │  │ Room code → full page    [Xem nhanh]        │
│   Load more Floors  │  │ Pagination                                 │
│ Load more Buildings │  └────────────────────────────────────────────┘
└─────────────────────┘

Quick view → one right-hand Sheet over the existing list
  Room code · status                                  [Close]
  Current location and Room facts
  [Chỉnh sửa] [Permitted lifecycle] [Mở trang chi tiết]
  Read / edit / lifecycle content occupy the same Sheet
```

- At `xl` and above, an opened navigator occupies an inline rail, approximately `w-64`, using existing spacing tokens. It starts collapsed on a fresh mount. The rail has a bounded, independently scrolling viewport so loaded locations do not stretch the document.
- Below `xl`, the same navigator content opens in an overlay Sheet and closes after a scope selection. Filters remain visible when it is closed.
- Room preview uses a modal right-hand Sheet at desktop, approximately `sm:max-w-xl`; below `sm`, use full available width and `100dvh` with safe-area padding.
- Permit only one workspace overlay at a time: location picker, Room preview/editor, or create dialog. No Sheet-on-Sheet or dialog-on-Sheet stack is introduced.
- Header/footer controls must not obscure focused fields. Body content scrolls independently; allow controls to reflow at zoom/narrow widths. Keep page-level horizontal overflow absent.

An overlay drawer is the lower-risk fit for the existing Sheet primitive. An inline preview would allow simultaneous list interaction but also compress the table beside the app sidebar and optional location rail. Defer that layout until evidence justifies it. Fluent distinguishes [inline and overlay drawers](https://fluent2.microsoft.design/components/web/react/core/drawer/usage); this proposal reuses BHMS components rather than importing Fluent.

## 4. P3.1 — URL, draft and history foundation

**Complexity: medium. Dependency: Phase 2 navigation contract.**

Add exactly one URL parameter:

```text
/app/properties/P?propertyId=P&tab=rooms&roomBuildingId=B&roomPreviewId=R
```

`roomPreviewId` identifies a Room preview, not the list's location or a new route. Edit/read/lifecycle presentation remains local state; reload opens read mode.

### Validation and compatibility

- Recognize this parameter only on the root Property workspace.
- Validate a single UUID. Duplicate, empty or malformed values produce a recoverable preview error; do not disable an otherwise valid Room list or issue a malformed detail request.
- Preview is valid only with missing `tab` or `tab=rooms`. An explicit incompatible tab plus preview produces a local notice with an explicit clear-preview action; do not silently change the tab/scope.
- Validate Room identity through the existing Property-scoped detail endpoint. A syntactically valid ID is never authorization.
- A readable Room outside current list criteria can still open. Preserve filters, page and count; do not relocate the workspace to match that Room.
- Preserve legacy redirects and dedicated detail/create routes. No automatic redirect to a drawer.
- Extend `property-workspace-search.ts`, `property-navigation.ts`, `audit-navigation.ts` and `audit-entry.ts` together. Keep external, cross-Property and nested Audit return-chain rejection.
- Audit may return to a validated read preview. **Mở trang chi tiết** returns to the background workspace without `roomPreviewId`; prevent recursive preview/detail return chains.

### Atomic transitions

Implement Room-specific transition helpers used by `useRoomFilters` and preview/navigation actions. This is a small typed transition layer inside Properties, not a generic router framework.

| Action | URL/history behavior |
| --- | --- |
| Open quick view | Push `roomPreviewId`, retaining committed scope/criteria/page |
| Open while search/type debounce is pending | Commit the latest valid drafts in that same push; reset page only if criteria changed; cancel the old timer |
| Close after a known list-origin open | Back only when location state proves the preceding entry is the matching background workspace |
| Close direct/reloaded/unknown-origin preview | Replace after removing preview; never blindly call Back |
| Browser Back/Forward | Follow URL, including reopening preview; apply existing dirty/busy guards for an editor |
| Select scope/change criteria/page | Preserve Phase 2 transition rules; remove preview in the same update if such a transition occurs |
| Switch tab | Push tab, remove preview, preserve committed Room and Structure parameters |
| Switch Property | Clear preview, old child IDs, filters, Structure selection and return chain |

Location state used for close provenance is only a navigation hint. Validate its normalized background URL and Property before using it; it does not grant access. Keep debounced text changes as replace and explicit selections as push. Preserve composition handling.

If an explicit action arrives before IME composition completes, cancel unfinished text
back to the committed criteria. A trailing composition-end event cannot overwrite that
newer action. Normal completed composition retains the existing 350 ms debounce.

**Acceptance:** malformed preview remains local; no pending timer overwrites a later action; close/reload/Back/Forward behave consistently; existing URLs and return security remain intact.

## 5. P3.2 — Quick Room detail

**Complexity: medium. Dependency: P3.1.**

### Reuse and ownership

- Add a labelled **Xem nhanh phòng {code}** action to table rows/cards. Keep the Room-code and full-detail links unchanged, including open-in-new-tab behavior. Avoid making the entire row the only trigger.
- Extract `RoomDetailContent` from `RoomDetail`: identity, type, current location, area, exact rent, capacity, status and current occupant count.
- Use the existing `roomsApi.detail` and `hierarchyKeys.room(actor, propertyId, id)` for both full page and preview. Do not use list data as authoritative mutation data or create a second detail cache.
- Query Room detail only while preview is valid and readable; consume AbortSignal. On A→B navigation, never display A's facts beneath B's heading. Existing list query/input/key remain unchanged by preview-only state.
- No speculative fetch for all visible Room details in this phase.

### States and actions

- Loading, retryable failure, forbidden/revoked and missing Room states are contained in the drawer. Close remains available on read failure.
- Render facts only while authorized. Clear previous facts on actor/Property/Room identity changes; suppress mutations while authority or the current read is uncertain.
- Null occupant counts continue to display **Chưa có dữ liệu**. Do not introduce tenant/contract placeholders that look like real data.
- Provide **Mở trang chi tiết**, eligible edit/lifecycle actions, and authorized Audit history. Keep existing labels, monetary parsing and business notes.

### Focus and list position

Extend the current `useRoomPosition`; do not add another position cache.

1. Capture document scroll, table scroll and initiating Room/action before opening an overlay.
2. Normalize the background position key without `roomPreviewId`. Preview-only changes must not trigger list restoration or reset drafts.
3. Keep the list mounted. Restore after Sheet unmount/scroll-lock release, once per close, using existing actor/revision isolation and 20-entry bound.
4. Return focus to the quick-view trigger. If the record no longer matches or exists, focus the results heading; direct-link close also uses that heading.
5. Background refresh must not steal focus or scroll. Editing a Room that exits the filters must not close its preview automatically.

Reuse Radix focus trapping, labelled title/description and controlled close behavior. Verify the installed version rather than assuming every capability of the latest [Radix Dialog documentation](https://www.radix-ui.com/primitives/docs/components/dialog).

**Acceptance:** quick view is one activation; list context survives close and full-detail round trips; failures do not break the list or expose stale identity data.

## 6. P3.3 — Optional hierarchy scope navigator

**Complexity: medium. Dependency: P3.1; can follow P3.2 independently of editing.**

### Scope semantics

- Root: all Rooms in the current Property, including direct Property Rooms and descendants.
- Building: its direct Rooms and descendant Floor Rooms, using the existing AND filters.
- Floor: that Floor, with its resolved Building.
- Expansion and selection are separate controls. Expanding a Building never changes the Room filter.
- Use current `roomBuildingId`/`roomFloorId`; no second selection store. Selector changes, URL reload and history must update the navigator's current marker.
- Legacy floor-only filters stay unresolved. Do not infer an ancestor or broaden the list. Retain the existing explicit remove-location recovery.
- Do not add direct-only/unassigned pseudo-nodes: the current Room list contract does not express those queries.

### Loading and large structures

- Extract the page-fetching portion of `useRoomLocations` into a shared typed hierarchy-page hook; leave selector open/search state in its adapter.
- Keep the same infinite-query data shape and `room-locations` key identity, so selectors and navigator share compatible cache entries/invalidation. Do not mount `useQuery` and `useInfiniteQuery` under the same key with different shapes.
- Fetch the first 50 Buildings only when navigation opens. Load Floors only for an expanded Building; keep one Building branch expanded at a time. This bounds active branches without eagerly fetching all nodes.
- Keep explicit **Tải thêm tòa nhà/tầng** and retry actions. A later-page failure preserves loaded nodes; cancellation stops obsolete reads.
- Resolve selected Building/Floor separately. If outside loaded pages, show a distinct current-location path above the paginated hierarchy. Do not fetch every preceding page or disturb server code ordering to reveal it.
- Inactive nodes remain readable/selectable, labelled inactive; write eligibility remains unchanged.
- No Room counts: hierarchy `totalCount` counts Buildings/Floors, not Rooms. Do not issue one Room query per node.
- No global hierarchy search or virtualization initially. Existing remote selectors remain the fast search fallback. Reassess virtualization only after measuring loaded-node rendering.

### Accessibility and errors

Use native expansion buttons with `aria-expanded`/`aria-controls`, labelled scope links with `aria-current`, visible focus and full wrapping labels. Retry/load-more controls remain native buttons in the appropriate branch. Do not use hover-only actions.

On an overlay selection, close navigation and focus the Room results heading after updated data renders. A branch read error is local; a missing/revoked selected branch must not auto-select another location. Expansion/collapse state is local to the mounted Property workspace and is not promised across reload.

**Acceptance:** navigation and selectors always agree; cold opening loads one Building page and no Floor/Room-detail fan-out; all loaded branches remain keyboard accessible.

## 7. P3.4 — Edit and lifecycle in the same drawer

**Complexity: medium–high. Dependency: P3.2.**

Refactor `RoomForm` presentation so it can render its existing form/controller in an **embedded** surface inside Sheet, in addition to current page/dialog behavior. Preserve existing defaults for all current consumers.

- One Sheet, one form and one mutation controller per open Room editor. Replace the read body with edit/lifecycle body; do not open an additional modal over the drawer.
- Share the fresh-editor-entry logic currently in `RoomDetail`: revalidate authority, fetch the current entity, then adopt that snapshot. Protect late reads with cancellation/generation checks.
- Reuse `useRoomForm`, `usePropertyCommand`, `useHierarchyDraft`, field validation, exact rent, accepted version and read-refresh recovery.
- Add an opt-in disabled-close state to SheetContent if needed; default behavior of other Sheet consumers stays unchanged. Busy writes/synchronization block close, Escape and navigation according to existing guards.
- Select/popover Escape closes that control first. Read-mode Escape closes preview; edit cancellation/discard follows existing dialog dismissal behavior. Route navigation still uses the existing unsaved-changes guard. Do not introduce a new confirmation policy.
- After successful edit/lifecycle synchronization, return to read mode with fresh facts and unchanged preview URL. If the Room leaves current filters, keep preview open and let list invalidation update matching results.
- On stale version, inactive ancestry or revoked access, preserve the draft and show current recovery. No automatic retry of a write or relocation of the Room.
- After a known committed write with failed synchronization, retain the disabled submitted state and existing read-only recovery/View room action. Do not turn this into an editable fresh form.
- Only the existing available↔inactive lifecycle commands are offered where permitted. Occupied/pending-move-in status is never an editable dropdown or implicit checkout.

**Acceptance:** quick edit requires one open and one edit activation before field work; save returns to read mode without a route change; all dedicated-page and existing dialog workflows still pass.

## 8. P3.5 — Save & add another

**Complexity: medium. Dependency: stable shared form presentation and Phase 2 creation recovery.**

Expose **Lưu và tạo tiếp** only in workspace Room creation. Ordinary create/save and dedicated create-page behavior remain unchanged.

### Submission and reset contract

- Use a secondary submit intent on the same form and the same POST pipeline. Capture intent from the actual submitter for that attempt; pressing Enter keeps ordinary create as the default.
- Extend `FormActionBar` narrowly for an optional secondary submit. Keep the ordinary submit first in DOM order so implicit submission cannot accidentally choose continuation. Both actions share pending/disabled reasons.
- After POST success, retain the committed-write guard until enriched detail, existing invalidations and authority refresh succeed.
- Only then announce the saved Room, keep the modal open, and begin a genuinely new create draft. Keep the last saved location, type, area, rent, capacity and initial status; explicitly tell the user which settings carry forward. Clear Room code, entity/version, reason, confirmation, validation errors, saved ID and prior submission intent.
- Focus **Mã phòng**. Do not increment a numeric code automatically or navigate/reset list filters/page to expose the saved Room.
- Keep the overlay stable. Implement a guarded create-draft reset in the existing controller/draft hook rather than unmounting/remounting the entire dialog and cycling focus. A shared draft reset API, if added, needs Building/Floor regression coverage and must leave existing consumers unchanged.
- Starting the next draft is allowed only after synchronized success, never after validation failure, unknown outcome, committed-read failure or failed authority refresh.
- Recovery preserves the original completion intent. A read-refresh recovery may eventually start the next draft once; it must never repeat POST or emit duplicate completion callbacks.
- Revalidate authorization and active ancestry on every subsequent submission. Retained fields are defaults, not approval to reuse stale authority.

Show a non-blocking saved confirmation with **Xem phòng vừa tạo**. Opening that link while a new draft has changes uses the existing navigation guard. Cancellation keeps existing modal-discard behavior. Do not introduce batch creation or multiple in-flight Room writes.

**Acceptance:** three explicit creates produce three POSTs; a double click produces one POST for the current draft; failed synchronization leaves submission locked and code/data intact until recovery.

## 9. File and API impact

Names below are proposed implementation targets, not files already created.

| Keep/refactor/add | Targets and responsibility |
| --- | --- |
| Keep | Room API adapters/contracts; PropertyContextProvider; exact money utilities; business mutation payloads; Building/Floor configuration routes |
| Refactor | `room-list-section.tsx`: compose navigation, one preview/editor and creation; retain one list/query owner |
| Refactor | `room-results.tsx`: explicit quick-view action while retaining full-detail links |
| Refactor | `room-pages.tsx`: extract shared facts and fresh-editor entry; preserve dedicated pages |
| Refactor | `room-form.tsx`, `use-room-form.ts`: embedded presentation, completion intent and guarded next-draft reset |
| Refactor narrowly | `use-hierarchy-draft.ts` and `form-action-bar.tsx` only for reset/secondary-submit support needed above |
| Refactor | `use-room-locations.ts`: reusable infinite-page loader plus existing selector adapter |
| Refactor | `use-room-filters.ts`, `use-room-position.ts`: atomic preview/scope transitions and background position identity |
| Extend | `property-workspace-search.ts`, `property-navigation.ts`, `audit-entry.ts`, `audit-navigation.ts`: validated preview intent and safe returns |
| Extend opt-in | `components/ui/sheet/sheet.tsx`: pending-close support and responsive composition; no global behavioral rewrite |
| Add inside Properties | `room-preview-drawer.tsx`, `room-detail-content.tsx`, `room-scope-navigation.tsx`, `use-room-preview.ts`, `use-room-editor-entry.ts`, `use-hierarchy-location-pages.ts`, `room-workspace-transitions.ts` |
| Keep unchanged unless a verified defect requires it | `property-structure-workspace.tsx`, Building/Floor dialogs and list behavior |

Use the existing actor/access-revision/Property cache identity and `hierarchyRefreshPolicy`. Read the same Room key in preview and detail; keep list keys based on API inputs, not preview/expansion state. Compatible hierarchy pages reuse `room-locations` keys and cancellation/invalidation recognition. No new backend endpoint, payload field, database migration, permission or lifecycle transition is required for this scoped proposal.

Aggregate node counts, direct-only queries, complete-tree search or arbitrary reordering would need separate API/product investigation and are excluded rather than simulated in the frontend.

## 10. Verification and measurable acceptance

Add behavior tests, not markup snapshots.

| Group | Required cases |
| --- | --- |
| URL/history | Missing/malformed/duplicate preview, incompatible tabs, direct load, close provenance, reload, Back/Forward, dedicated links, safe Audit return and rejection cases |
| Draft coordination | Open preview/select scope during pending search and composition; no dropped text or stale timer overwrite; independent Structure filters remain intact |
| Read identity | Slow A response after B, missing/revoked/cross-Property Room, preview outside list criteria, actor/revision switch |
| Navigation | Property-only/Building-only/Floor Rooms, unresolved floor-only URL, inactive node, selected path outside first page, >100 locations, branch cancellation and later-page retry |
| Editor | Fresh read before edit, correct versions, stale conflicts, active ancestry, unknown occupants, exact Int64 rent, restricted lifecycle commands, dedicated-page regressions |
| Continue create | Enter/default intent, three successive creates, changed location/defaults, duplicate code, double click, committed-read failure, invalidation failure, recovered continuation once, authority revocation |
| Focus/position | Quick-view trigger return, missing-row fallback, vertical/horizontal scroll, no refetch jump, Sheet scroll locking, one overlay, embedded editor cancel/save, nested selector Escape |
| Accessibility/responsive | 375/768/1024/1440px, actual 200% browser zoom where feasible plus existing zoom-equivalent fixtures, long labels, keyboard-only operation, screen-reader smoke test, reduced motion, no page overflow |

Specific expected outcomes below are design targets, not measured improvements:

- Inspect Room: one quick-view activation; close returns to the same list/context.
- Change Floor in an already visible expanded Building: one scope activation. Hidden navigation/branch adds explicit opening/expansion steps; do not count these as one action.
- Edit: quick view → edit → field changes → save, with no page navigation.
- Create next Room: continuation save → focused blank Room code, without reopening the dialog.
- Open navigation: one 50-item Building request; no automatic request per Floor/Room/node. Cached reads may avoid that request.
- Filtered counts always come from the current list response; zero synthesized node/status totals.
- One POST per explicit create draft and one mutation pipeline across all presentations.

Measure task completion time and errors against the Phase 2 baseline with the same fixtures/tasks. Set time-improvement thresholds only after baseline measurement; no benchmark is assumed here.

Run from `apps` after implementation:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn test:ci
yarn test-e2e room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency
yarn build
git diff --check
```

`room-quick-operations` and `room-scope-navigation` are proposed new browser suites. Record actual results, warning counts and skipped checks at execution time. Keep mocked evidence separate from authenticated API, assistive-technology and deployment acceptance.

## 11. Delivery, risks and rollback

| Change set | Deliverable | Dependency | Main risk | Gate |
| --- | --- | --- | --- | --- |
| 0 · baseline | Review/freeze Phase 2; confirm proposed product defaults | Existing workspace | Mixing unreviewed changes | Identifiable baseline and documented acceptance gaps |
| 1 · medium | URL/history, atomic transitions, reusable Room facts/editor entry | 0 | Broken returns or lost drafts | Navigation/security/draft tests pass |
| 2 · medium | Read-only preview and position integration | 1 | Scroll lock/focus, stale Room data | Read, error and return flows pass at all target widths |
| 3 · medium | Optional hierarchy navigator and shared page loader | 1 | Node fan-out, cache-shape mismatch | Bounded requests, independent errors, keyboard and selector parity |
| 4 · medium–high | Embedded edit/lifecycle in one Sheet | 2 | Duplicate forms, stale versions, nested overlays | Shared command and failure-recovery regressions pass |
| 5 · medium | Save & add another | 4's shared form support | Replaying committed creates or retaining identity | Consecutive/failed/recovered create tests pass |
| 6 · medium | Integrated QA, documentation and release evidence | 2–5 | Mock results mistaken for live acceptance | Full checks and separate live/release decision |

Read-only preview can be reviewed/released before embedded writes. Navigation is also independently reviewable. Do not enable continuation until its committed-write recovery gate passes. No calendar estimate is committed; sizing assumes unchanged APIs and no new tree dependency.

Update the Room integration plan, operational UI contracts, page inventory and a new `room-workspace-phase-3-verification.md` with actual evidence. Preserve the Phase 2 record as historical evidence.

No feature-flag framework or data migration is proposed. Retain full-detail links and filters as functional fallbacks. Roll back to the Phase 2 frontend release; preview URLs should degrade to the underlying valid workspace without altering filters if a downgraded build ignores the new parameter. Verify that behavior against the exact release being used for rollback.

## 12. Accepted implementation decisions

1. Filters stay default; hierarchy navigation is optional, current-Property only, and uses native disclosure semantics in Phase 3.
2. Quick view is an overlay Sheet; the Room-code link continues opening the dedicated page.
3. Editing/lifecycle uses the same Sheet and existing form pipeline, with no stacked modal or inline table editing.
4. Only `roomPreviewId` is added to URL state; expansion and editor mode stay local.
5. Continuation carries the explicitly listed last-saved settings, clears identity/code, and starts only after complete synchronization.
6. Scope remains frontend only; advanced views, counts and downstream business integrations remain deferred.

The initial planning task changed documentation only. Implementation was subsequently authorized by the user. Local implementation evidence is tracked separately; this document does not certify authenticated backend acceptance or production readiness.
