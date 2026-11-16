# Minimal Visual Structure Explorer — refinement plan

Date: 2026-10-30. Status: implemented following user authorization; frontend verification is recorded in the [refinement evidence](../../evidence/minimal-structure-refinement-verification.md). Live/manual acceptance remains separate.

## 1. Recommendation and scope

Refine the existing Structure explorer rather than replace the Property/Room architecture. Preserve its Property authority, lazy branch queries, explicit Building/Floor selection, existing create dialogs, Detail routes, mutation recovery and Rooms Quick View. Replace the administrative presentation and page-switching model inside Structure.

This is a new refinement increment, labelled R0–R5 below; it does not redefine the previous P0–P6 delivery.

The desired composition is:

```text
Cấu trúc khu trọ                                      + Thêm tòa nhà

Phòng độc lập                              [secondary Rooms-list link]
[ + Thêm phòng ] [ P01 / Trống ] [ P02 / Đang thuê ] ...
                              Xem thêm

⌄ B1 · Tòa nhà A                                            Chi tiết
  Tầng 1   Tầng 2   Tầng 3       + Thêm tầng       Chi tiết tầng
           ━━━━━━
  [ + Thêm phòng ] [ 201 / Trống ] [ 202 / Đang thuê ] ...
                              Xem thêm

› B2 · Tòa nhà B                                            Chi tiết
                              Xem thêm tòa nhà
```

The secondary Rooms-list link remains a quiet scoped navigation action, not a footer beside Add and Load More. Floor detail and creation are separate controls from Floor selection. No automatic Floor selection is introduced.

In scope: Structure composition, Room/Add tiles, Floor navigation, progressive server reads, contextual actions, notification cleanup, responsive layout and preservation of navigation/recovery. Rooms-tab redesign, Detail redesign, Room business rules, new backend endpoints, database changes, permission changes, drag-and-drop, floor plans, global search and bulk operations remain outside scope.

## 2. Evidence and current-system comparison

Reviewed the supplied textual brief, current source, [design authority](../../DESIGN.md), [feedback conventions](../../ui/notification-feedback.md), [current UI contracts](../../ui/operational-ui-contracts.md) and [previous P2–P6 evidence](../../evidence/flexible-room-location-p2-p6-verification.md). Also inspected the existing mock-backed 1440px Structure capture; it is historical visual evidence, not a fresh browser run. The new attachment contains the text file only; the three referenced design images are not available in that attachment. Their exact appearance is therefore not an implementation authority.

The previous record reports 1,086 unit tests and 48 Chromium scenarios passing. Those checks were not rerun for this analysis. The brief states the backend feature is complete; that does not establish authenticated runtime/migration acceptance, which remains unverified in the prior evidence. No backend availability claim is made here.

| Area | Current implementation | Recommended refinement |
| --- | --- | --- |
| Overall architecture | Property Rooms/Structure/Information; existing Structure boundary | Retain; modify feature composition |
| Independent Rooms | Bordered wrapper, description, range/count, grid, pagination and action row | Heading, shared compact grid with Add tile, local state and Load More |
| Building | Single-expanded Building with separate Detail link; active-state constraints | Retain behavior; quiet section edge/separator, less padding and fewer nested borders |
| Floor | Separate heading/action row, solid selected button or searchable selector, duplicate selected identity/detail row | One compact navigation row with underline selection, Add and Detail |
| Room tiles | `min-h-24`, distributed code/status, 2/3/4/6 viewport-based columns | Smaller bounded-width tiles, centered code and compact textual status, actual-width wrapping |
| Creation | Buttons below grids; existing dialogs and parent checks | One Add tile per eligible Room grid; existing dialog/controller |
| Loading | Independent, Building, Floor and Floor-Room page-switching controls | Independent infinite queries and explicit append controls; no numbered pagination |
| Feedback | Existing command toast plus explorer `notice` text and saved-item link | Existing toast owns success; remove duplicate success copy, preserve one contextual Detail affordance |
| Navigation | Strict URL namespaces/aliases, safe return paths, scoped detail hydration | Preserve parsers/authority; adapt legacy page entry and retained loaded windows |
| Position | Bounded actor/revision-scoped cache stores scroll/focus | Restore against retained infinite pages; defined fallback after cache expiry |
| Large screens | Property detail uses `PageShell contentWidth="wide"` | Structure may opt into `fluid`; other modes keep their current width |

Core source owners:

- [PropertyStructureWorkspace](../../../apps/src/features/properties/structure/components/property-structure-workspace.tsx): composition, Building/Floor reads, creation and inline notice.
- [StructureRoomSection](../../../apps/src/features/properties/structure/components/structure-room-section.tsx): paginated Room query, repeated headings/counts, empty states and footer actions.
- [CompactRoomGrid](../../../apps/src/features/properties/rooms/components/compact-room-grid.tsx): shared Room Detail links and tile geometry.
- [StructureFloorSelector](../../../apps/src/features/properties/structure/components/structure-floor-selector.tsx): adaptive selection, remote-search input and separate pagination.
- [useHierarchyLocationPages](../../../apps/src/features/properties/shared/hooks/use-hierarchy-location-pages.ts): existing infinite-query precedent used by Room selectors/navigation; it uses 50-item pages and its own cache shape.
- [query-keys](../../../apps/src/lib/query-keys.ts): key decoding, actor/Property scope, cancellation and hierarchy invalidation.
- [useStructureSearch](../../../apps/src/features/properties/structure/hooks/use-structure-search.ts), [workspace search](../../../apps/src/lib/property-workspace-search.ts), [Structure position](../../../apps/src/features/properties/structure/hooks/use-structure-position.ts): URL and restoration ownership.

## 3. Visual decisions

### Room and Add tiles

Use a compact, neutral tile with prominent Room code and a small text status. Retain semantic status colors, existing radius/border/focus tokens and the current Vietnamese status vocabulary. Do not add decorative Room icons, gradients or a new palette.

Target roughly 96–112px width and 80–88px minimum height, with 8px gaps; confirm dimensions against actual workspace widths. Use a content-width-driven wrapping grid with bounded column width and start alignment. Do not stretch one Room across an empty row. At 375px expect two or three columns depending on section inset; long codes must remain readable without page overflow. Avoid fixed heights that clip large text. Where a code is visually constrained, expose its complete value on keyboard focus as well as hover.

Render Add first as a real `button` in a sibling `li`, using a dashed edge, Plus icon and `Thêm phòng` label. Share its geometry with Room links, but keep it visually secondary. Twenty Room records means at most twenty Room tiles plus one Add tile; the action does not consume a server record slot. Retain stable keys and `data-structure-focus` identifiers.

Room tiles remain native Detail links with accessible code/location/status context. No nested actions, pricing, occupants, inline editing or Quick View. Do not change tiles used by Rooms results; this shared grid is Structure-owned.

### Building and Floor composition

Use a simple Building header with expansion, code/name, Detail and an inactive marker only when relevant. Keep one Building expanded. Replace repeated wrapper cards with spacing and at most one quiet boundary per Building.

Remove visible `Các tầng`, repeated selected Floor heading, `Phòng trên tầng`, range/count text, page footers and explanatory paragraphs in ordinary populated states. Keep semantic region names available to assistive technology.

Floor selection uses underlined text buttons for a complete small set (initial threshold: at most six). Allow only local horizontal scrolling when the row is constrained. Larger collections, active search or filtering use the existing searchable selector with remote Load More. Choose based on real content/width; preserve a stable widget while it has focus or is open. Retain selected identity hydration outside loaded/search results.

For the small set, use native buttons in a labelled group with `aria-pressed`; tab-like styling does not require inventing incomplete `tab` semantics. Tab/Enter/Space remain native. If actual ARIA tabs are chosen later, implement their full keyboard/panel contract together. Add Floor sits beside navigation; the selected Floor's Detail control stays separate, labelled with that Floor's identity and a 44px target.

Keep Building/Floor server search and status semantics. Present advanced controls in a compact labelled disclosure or selector surface; reveal active criteria/reset so a filtered empty list cannot look like an empty Property. Do not silently remove inactive records or existing filters for visual simplicity.

### Width policy

Keep the existing PageShell and gutters. On large screens, make Structure alone eligible for `fluid` width through the existing width API; do not globally widen Rooms, Information or Detail pages. Validate header/content alignment and tab transitions. Most space savings should come from composition and tile density before altering the shared shell.

## 4. Progressive loading and cache ownership

### Queries

Use TanStack `useInfiniteQuery` around the existing scoped adapters. Each Room request is at most 20 records; fresh normal entry starts at page 1. Building and Floor collections also use bounded explicit loading, initially 20 records per request. No eager hierarchy enumeration, automatic Load More loop or intersection-triggered loading is needed.

Initial Structure requests: Buildings and independent Rooms. Expansion requests only that Building's Floors; selection requests only that Floor identity and Room window. Cached branches may be reused, but never rendered beneath a different selection.

Infinite and ordinary query results have different data shapes. **Do not reuse `hierarchyKeys.rooms/buildings/floors` keys for infinite data.** Add distinct Structure query families, e.g. `structure-rooms`, `structure-buildings`, `structure-floors`, with actor/revision, Property, exact branch, normalized server filters, page size and initial anchor identity. Loaded-next-page counts belong to the infinite data, not the filter object. Keep Rooms/Detail/form-selector caches unchanged.

Extend `isAppQueryKey`, `queryResource`, cancellation/Property policies and hierarchy refresh coverage in the same change. Map the new families to the appropriate canonical resource/parent identity, or explicitly cover them in the policies; test the result with a real QueryClient. Update the position-cache removal subscription, which currently watches the literal `rooms` family, so logout/authority cleanup continues to clear Structure state.

The existing `useHierarchyLocationPages` demonstrates the pattern, but is not a drop-in replacement: its 50-item pages, shared form/navigation consumers and shape should not be changed to achieve Structure styling. Prefer small feature-owned typed query composition over a broad generic data-hook refactor.

### Append, errors and consistency

- Use returned page/page-size/total metadata and requested page parameters to determine the next server page; never derive it from the deduplicated visible length.
- Preserve server ordering and deduplicate merged results by stable ID. Repeated IDs must not create duplicate tiles, but deduplication is not a substitute for valid server filtering.
- Guard repeated Load More activations while a page/refetch is in flight; pass AbortSignal and keep old-scope results out of the current branch.
- Keep current tiles visible during incremental loading or a transient incremental failure. Show compact retry at the failed boundary. Stop when the server reports exhaustion; stop safely on an unexpected empty page rather than requesting forever.
- Authentication, authority or scope loss overrides stale-data retention: hide protected content and use existing session/permission recovery. An invalid-response page must fail validation rather than silently remove its bad rows.
- Let the local section own progressive-query loading/error presentation, using existing silent query-feedback metadata where appropriate to avoid duplicate automatic error toasts. Mutation feedback continues at the command boundary.
- Revalidate loaded pages after successful creates through the existing command refresh policy. Do not manually inject a new Room at an old location if the form's editable location changed. Never replay POST after a committed write.

Offset pagination is not a snapshot: concurrent inserts/deletes can move page boundaries. Stable-ID merging prevents duplicate display; sequential revalidation of retained pages addresses shifts after local mutations. Do not promise perfect snapshot consistency without a backend cursor contract, which is outside this increment.

Do not evict earlier pages with `maxPages` while promising that all loaded Rooms remain visible. Unmounted branch queries use the existing query-client lifecycle; no new global store or eager cache warming. Assess large explicit loads in verification before considering virtualization as a separate measured optimization.

## 5. URL compatibility and restoration

Keep `tab`, selected Building/Floor, filters, Property identity and safe `returnTo` validation. Keep Rooms criteria independent. Retain valid legacy alias normalization and malformed-state recovery; no cross-Property broadening.

Recommended compatibility policy:

| Case | Behavior |
| --- | --- |
| Fresh entry without legacy page state | Start at page 1; append on explicit Load More; do not add one browser-history entry per load |
| Existing `structure*Page/PageSize` URL or alias | Accept as a bounded initial anchor window, not a request to fetch pages 1 through N |
| Legacy Room page size differs from 20 | Choose the 20-record window containing its former first-record offset; do not request a larger Room page |
| Earlier records exist before a legacy anchor | Offer a compact explicit `Tải các mục trước` progressive action that prepends one bounded page and preserves the visual anchor; no page numbers or page replacement |
| Detail return with retained query cache | Restore loaded data, originating tile/trigger and scroll after matching content is ready |
| Reload or expired cache | Restore selected identities, filters and URL anchor with bounded reads; exact appended extent/pixel scroll is not guaranteed |
| Hidden/removed origin | Focus the selected section or Structure heading without selecting another branch |

The legacy-only prepend action is a compatibility tradeoff: it avoids silently discarding existing deep links or fetching arbitrarily many preceding pages. Normal new entries show only Load More. This policy should be covered before removing the old pagination components.

Store appended extent in the existing scoped query cache, not a new URL page-count parameter. Keep a stable query identity while Load More appends. A selection/filter change starts a different query; a return to a cached scope may restore its retained window. Search changes reset only their own collection window; Floor changes leave independent Rooms untouched. Building changes clear dependent Floor selection/filter/window as today.

Extend position readiness beyond a boolean derived from `isFetching`: cached matching content may restore before a background refresh, while initial/selected-node loading must finish first. Load More itself must not rerun page-position restoration. Retain the existing cancellable-frame protection, flat keyed pinned-Building rendering and modal scroll-lock handling.

## 6. Creation, feedback and local states

Reuse existing Building/Floor/Room dialogs, active-parent checks, authority recheck, dirty guards, exact rent handling, optimistic-concurrency protection and committed-write recovery. Preserve the Room-to-Floor single-modal draft handoff and Rooms-only Save and add another.

Hide Add for users without manage capability. For managers blocked by inactive parents, retain a disabled contextual Add control with a concise accessible reason. Do not collapse a meaningful business blocker into an unexplained missing action. The grid Add action opens the same editable contextual location as the current external button.

Success is already reported by `usePropertyCommand`/operation feedback. Remove the explorer's repeated `Đã tạo ...` sentences and banner state. The existing notification model has title/message/resource fields and no action/link API. Do not assume a toast CTA exists or expand the global notification system solely for this feature.

Preserve the useful saved-entity navigation with one small contextual `Chi tiết mục vừa tạo` link, labelled with its code, in the corresponding section action area. It is a navigation affordance, not another success message; it matters when sorting, search or an edited location puts the saved result outside the visible data. Keep it actor/Property-scoped and avoid automatically selecting/opening the new Building/Floor. This is the recommended reconciliation of notification-only feedback with the existing saved-item workflow.

Separate local states:

| State | Presentation |
| --- | --- |
| Initial loading | Restrained local loading/skeleton with no fake totals |
| Empty and can create | Add tile plus concise context; no large empty illustration or repeated explanation |
| Empty and read-only | One short empty label |
| No selected Floor | Short selection prompt; no invalid Building-only Room Add |
| Filtered no match | Short result message and clear-filter action |
| Initial read failure | Local error and retry; preserve other independent sections |
| Incremental read failure | Retain validated tiles/options and retry at Load More |
| Saved but refresh failed | Existing committed-save warning and persistent dialog recovery, never a new failed-write toast or repeated POST |

## 7. Accessibility and responsive acceptance

Retain semantic section names even when duplicate visual headings disappear. Keep Room links and Add buttons distinct, no nested interactive controls, textual status and visible focus. Every Floor/detail/expand/Add target remains at least 44px. Use existing shared focus tokens and reduced-motion behavior.

Keep Load More focus stable as results append; announce a short new-result count using a polite status region without restoring visible range/total footers. When the last Load More control disappears, move focus to the first newly appended item only if that control held focus. Prepending preserves the previously visible item's position. Failed loads keep focus on retry. Pointer-driven operations must not cause unsolicited focus jumps.

Verify 375/768/1024/1440px and an ultrawide viewport to exercise the current 1280px width cap. Test both sidebar states and actual inner widths, long names/codes, enlarged text, keyboard, reduced motion and actual browser zoom when available. Confine Floor navigation overflow to its row; no horizontal page scroll. Report actual zoom and screen-reader checks separately from simulated reflow.

The UI/UX skill search did not yield a specific verified pattern for Load More focus after one retry. These focus proposals follow the inspected BHMS controls and should be validated in the browser rather than treated as a database-backed prescription.

## 8. File impact

| Files/area | Planned responsibility |
| --- | --- |
| `components/property-structure-workspace.tsx` | Minimal Building composition, progressive collection wiring, contextual actions, removal of duplicated notice copy |
| `components/structure-room-section.tsx` | Append-oriented local states, Add tile ownership, quiet scoped Rooms link, no range/page footer |
| `components/compact-room-grid.tsx` | Shared bounded tile geometry, optional sibling Add tile, native links/status/accessibility |
| `components/structure-floor-selector.tsx` | Underline group, stable searchable fallback with remote Load More, inline Add/Detail |
| New focused Structure query hook(s) | Typed infinite adapters, exact scope/page identities, deduplication and incremental state |
| `lib/query-keys.ts` and tests | Distinct infinite families, decoder, scope/cancellation/refresh coverage |
| `hooks/use-structure-search.ts`, `lib/structure-search.ts`, `lib/property-workspace-search.ts` | Legacy anchor compatibility and isolated filter transitions; retain safe URL schema |
| `hooks/use-structure-position.ts` | Retained-window readiness, focus fallback, prepend anchoring and family cleanup |
| `components/property-detail.tsx` | Narrow Structure-only width-policy adjustment |
| Existing Structure/Workspace/quick-operation/navigation tests | Replace obsolete paging/heading assertions while preserving workflows and security cases |
| Current integration/UI inventory/contracts and new evidence | New loading/URL behavior and separate execution/release boundaries |

Do not modify shared DataTablePagination or the existing form-selector infinite hook for this feature. Do not redesign notifications, Rooms results or Detail forms. Any necessary adapter/key change must remain compatible with those consumers.

## 9. Delivery sequence and exit gates

| Phase | Work | Exit gate |
| --- | --- | --- |
| R0 — Baseline | Preserve the dirty checkout; inventory consumers, fresh representative captures and existing test expectations; confirm live acceptance prerequisites separately | No existing work overwritten; source/mock/runtime evidence distinguished |
| R1 — Data/state foundation | Distinct infinite keys and policies, 20-record Room reads, append/legacy-anchor behavior, cancellation and restoration contract | Cache-shape isolation, real invalidation/cancellation, malformed URL and independent-scope tests pass |
| R2 — Room surface | Shared Room/Add tile geometry, minimal Independent/Floor presentation, local states and Load More | At most 20 initial Rooms, stable append, one Add action, no traditional Room pagination |
| R3 — Building/Floor navigation | Quiet Building sections, progressive Building/Floor reads, underline/select navigation with contextual Add/Detail | No traditional pagination anywhere in Structure; no descendant fan-out or automatic selection |
| R4 — Workflow/feedback | Notification deduplication, saved-item Detail affordance, modal/focus return, stale/saved-read recovery | No lost draft, duplicate mutation, hidden recovery or wrong-location insertion |
| R5 — Verification/docs | Responsive/keyboard/performance review, focused then full checks, documentation and truthful evidence | Acceptance matrix passes; unresolved live/manual evidence explicitly recorded |

R1 precedes replacing page controls. This avoids a cosmetic Load More button that merely replaces rows, collides with list caches or loses return context. Implementation was subsequently authorized by the user.

## 10. Verification matrix

Contract tests remain unchanged unless a new query-key shape requires additional decoding coverage. Add behavior tests rather than assertions that simply mirror CSS implementation.

- 0/1/20/21/40/41 Rooms; Add is not counted as a Room. Append order, exhaustion, repeated IDs, an empty later page and rapid repeated activation.
- Initial versus incremental errors; old tiles survive transient Load More failure. Permission/session loss clears protected data even if pages were cached.
- Independent and Floor grids load independently. Switching A to B while A resolves cannot display A's Rooms/options beneath B.
- Building/Floor lazy reads, more than one page, selected off-page identity, filtered no match, inactive parents and read-only views.
- Real QueryClient key isolation from ordinary Room/Building/Floor queries; mutation refresh, actor/revision cancellation and Property switch.
- Normal URL, old aliases, legacy page/size anchor, prepend scroll stability, malformed/duplicate/conflicting input, safe Audit return and rejected cross-Property returns.
- Detail Back/Forward and explicit return after Load More; preserved query cache, expired-cache fallback, absent origin, dialog close and last-load focus behavior.
- Independent/Floor create defaults, editable location, no automatic selection, out-of-filter saved-item navigation, Floor-create cancel/save/refresh failure, single POST and preserved Room draft.
- Existing Rooms filters, table/cards, Quick View, Detail commands, rent precision, no-op/concurrency/authority guards and Save and add another remain regression-covered.

Use repository scripts from `apps`: `yarn check-types`, `yarn lint`, `yarn check-boundaries`, `yarn test:ci`, focused affected Playwright suites and `yarn build`; validate changed documentation links and `git diff --check`. Run focused tests first, then a full serial unit run without simultaneous browser workload. The prior verification recorded an unrelated timeout under concurrent workloads; do not weaken that test.

Browser selection should include `structure-explorer`, `room-browsing`, `room-workspace`, `room-scope-navigation`, `room-quick-operations`, hierarchy workflows, compact modals, validation layout and UI consistency. Rewrite assertions for removed headings/page numbers without deleting the underlying workflow checks. Keep previous evidence historical and add a new refinement execution record.

## 11. Risks and boundaries

The largest implementation risk is cache/navigation migration, followed by focus preservation and feedback ownership; tile CSS is comparatively small. Distinct infinite keys, bounded legacy entry, explicit retry ownership and mutation-policy coverage address those risks.

The existing page API cannot guarantee a snapshot under concurrent external writes. Extremely large manually loaded grids may eventually need virtualization; introduce it only after measurement, with a separate accessibility/restoration decision. Exact appended depth after reload/cache expiry is explicitly weaker than retained-cache return and should not be advertised otherwise.

Backend/database work is outside this task. Reuse the prepared Room live suite once a compatible authenticated isolated environment is available, and adapt only UI selectors affected by refinement. Mock passes do not establish deployed permissions, migration constraints or real-database concurrency. Missing live evidence need not block planning or frontend implementation, but must remain visible at release acceptance.

This document originated as analysis only. The user subsequently authorized implementation; see the dated refinement evidence for current execution results. Earlier verification records remain unchanged.
