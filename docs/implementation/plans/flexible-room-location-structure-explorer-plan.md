# Flexible Room Location and Visual Structure Explorer

Date: 2026-10-30. Status: P0–P5 implemented; P6 frontend verification/documentation completed with final results in the current evidence record. Authenticated runtime/migration acceptance remains open.

Initially delivered as analysis and planning only. Subsequent user instructions authorized P0/P1 and then P2–P6 implementation; see the [P0/P1 record](../../evidence/flexible-room-location-p0-p1-verification.md) and [current P2–P6 record](../../evidence/flexible-room-location-p2-p6-verification.md). Existing uncommitted changes remain the preserved baseline. Backend, database, dependency and configuration changes remain outside this increment.

## 1. Recommendation and scope

Keep the existing three Property tabs and Room Workspace architecture. Replace the Structure tab's two management tables with a vertically composed explorer: Independent Rooms, a single-expanded Building accordion, a Floor selector, and compact Room links. Align the complete frontend Room boundary with the paired-location contract before connecting that explorer.

The two valid write locations are:

| Form location | buildingId | floorId |
| --- | --- | --- |
| Independent | null | null |
| In Building | non-empty UUID | non-empty UUID |

Building-only and Floor-only writes and responses are invalid. **List filters are different:** the backend still permits Building-only or Floor-only filtering. A Building filter means all descendant Rooms. Do not apply the write-pair rule to ordinary list filters.

`independentOnly=true` restricts reads to independent Rooms. False and omission mean no additional restriction, not Building Rooms only. True combined with either location filter is invalid.

Retain existing Property scope, capabilities, actor/access revision keys, exact rent transport, versions, recovery, detail routes, Rooms Quick View, and Rooms-only consecutive creation. Keep product labels in Vietnamese and use the existing BHMS visual tokens.

Implemented scope interpretation: the supplied brief both preserves the current Rooms Quick View and says edit/lifecycle belong on Detail pages. This plan applies the Detail-only restriction to **Structure**, preserving the existing Rooms Quick View including embedded edit/lifecycle. Removing commands from Quick View would be a separate product change.

## 2. Sources and evidence boundaries

Primary sources inspected:

- Supplied attachment: `BHMS — Frontend Implementation: Flexible Room Location & Visual Structure Explorer`.
- [Current backend Room contract](../../../../BHMS_Backend/docs/integration/properties/room-contract.md), reviewed 2026-10-30.
- Backend Room endpoint, Create validator, list validator/query handler, and paired-location migration/configuration. Source supports the documented invariant and filter; it does not establish what is deployed.
- Current frontend files listed in section 11, including untracked Phase 1–3 files.
- [Design authority](../../DESIGN.md), [operational UI contracts](../../ui/operational-ui-contracts.md), and [UI change record](../../ui/ui-change-template.md).
- [Phase 3 verification record](../../evidence/room-workspace-phase-3-verification.md) and existing mock-backed 1440px/375px Structure screenshots in ignored `apps/test-results`.

Fresh execution during this analysis:

| Check | Result and limit |
| --- | --- |
| Git status/diff inspection | Substantial existing tracked and untracked Workspace changes; preserved |
| Focused Vitest baseline | 112/112 tests, 9/9 files passed; React `act(...)` warnings emitted |
| Installed Zod UUID probe | `z.string().uuid()` accepts `00000000-0000-0000-0000-000000000000` |
| `git diff --check` before this document | Pass; Git emitted existing line-ending notices |
| Visual review | Existing mock screenshots, checked against current source; no fresh browser session |

The focused baseline covered Room contracts/adapters, list scope, Property/Room navigation, query keys, Room workflows, Workspace, and quick operations. Passing the current suite does not establish compatibility with the new requirements: its fixtures/assertions still permit or exercise old behavior.

The Phase 3 document currently records 1,001 unit/integration tests and 43 Chromium scenarios passing on 2026-10-30. These are historical recorded results, not full-suite reruns for this analysis. No fresh type check, lint, full suite, build, browser run, authenticated backend request, runtime OpenAPI inspection, or migration verification was performed here.

## 3. Comparison with current implementation

This table describes the original planning baseline. Implemented changes are recorded separately in the verification records above; it is not a description of the current UI.

| Area | Current implementation | Required change |
| --- | --- | --- |
| Property tabs | `PropertyDetail` already owns Rooms/Structure/Information; Rooms is default | Keep composition and default |
| Location schemas | `validLocation` checks only that a Floor implies a Building | Enforce both-null or both-present for create/update/mutation/read |
| Identifier validation | Shared `uuidSchema` checks UUID syntax and accepts nil UUID | Add Room-specific non-empty UUID validation without broad unrelated schema changes |
| Independent filter | Missing from `roomListInputSchema`, Room URL keys, filters and query-key decoder | Add end-to-end support and false/omission normalization |
| Response boundary | Scoped IDs and enriched responses already use contract parsing | Strengthen pair validation; reject invalid pages, never silently drop rows |
| Room form | Optional Building/Floor selectors; Building change clears Floor | Add explicit location mode and mode-aware required fields |
| Location options | Lazy, paginated, searchable options with separate selected-ID hydration | Reuse; add form-specific active option queries and reliable empty-state metadata |
| Structure layout | Building table beside selected Building and Floor table | Replace with vertical explorer |
| Inline management | Building edit/lifecycle and `FloorListContent inlineActions` | Remove these entry points from Structure; retain existing Detail commands |
| Structure Room previews | No independent section or selected-Floor compact Room grid | Add two bounded Room queries sharing one presentation component |
| Create dialogs | Existing Building/Floor dialogs and reusable Room form | Reuse existing writes; add explorer composition and missing-Floor handoff |
| URL/navigation | `structureBuildingId`, Building `q/status/page/pageSize`, `floor*`, `room*`, safe return validators | Extend namespaces, selected Floor, independent pagination, aliases and return validation together |
| Detail configuration links | `ScopeWorkspaceLinks` opens Structure at Building; Floor context is not selected there | Preserve Building and Floor in explorer entry links |
| Quick View and recovery | Already shared Room facts/editor, guarded history, committed-write recovery | Preserve and regression-test |
| Mocks/tests | Mock handlers reuse old schemas; browser browsing fixture includes a Building-only Room | Update valid fixtures and add independent backend-behavior assertions |

Visual findings: desktop splits related hierarchy across two large panels and exposes competing commands; mobile stacks those panels into a long management flow before reaching Floor content. The redesign should make the parent-child relationship visible through proximity and selected state, while placing creation beside the target location.

## 4. Decisions that complete the supplied brief

1. **No automatic selection:** entering Structure selects neither Building nor Floor unless a validated URL supplies them. Selecting a Building shows a Floor prompt; it does not automatically select the first Floor.
2. **One Building expanded:** a different Building clears selected Floor and dependent Floor/Room state atomically. Collapsing the current Building clears the same dependent state.
3. **Bounded pagination:** use ordinary server page navigation for Building, Floor browsing, independent Rooms and selected-Floor Rooms. Defaults are 20; preserve supported values through 100. This avoids an accumulating Room grid and makes return-state restoration explicit.
4. **Small Floor sets:** use labelled segmented selection buttons when the complete unfiltered Floor set is at most six items and fits the content region. Otherwise use the existing remote searchable selector. On narrow content widths use the selector. Use `aria-pressed` for segmented buttons, not incomplete tab semantics.
5. **Floor selector paging:** large sets expose explicit previous/next page controls in an adjacent Floor browsing control; reuse existing selector search/keyboard semantics and add a narrow feature-level adapter if its current Load More API cannot represent pages. Do not redesign the shared selector globally.
6. **Off-page selection:** hydrate selected Building/Floor through scoped detail endpoints. Keep a selected Building outside the current page as a clearly labelled pinned section, rendered once and excluded from page totals. Keep the selected Floor's label even if it is outside the options page/search. Never scan every page to locate a selection.
7. **Inactive data remains readable:** include inactive Buildings/Floors/Rooms in browsing by default, with textual status. Hide unauthorized creation; explain lifecycle-based unavailability next to disabled creation controls. Management remains available through Detail.
8. **Structure overview is independent of Rooms filters:** Room search/status/type/availability filters do not silently restrict the two explorer grids. Preserve those criteria when moving between tabs, but use explicit scope-aware handoffs for “View list”.
9. **Create completes in place:** no automatic accordion/floor/page change. Show a saved-entity Detail link even when sorting, filters, pagination or an edited location place the new entity elsewhere.
10. **Reuse without extra scope:** no new package, global store, aggregate endpoint, complete hierarchy load, new Quick View, bulk action, drag-and-drop, or lifecycle behavior.

## 5. Target UI and interaction

### Structure layout

```text
Property identity and existing tabs

Structure heading                                      Add Building

Independent Rooms
Short explanation
[P01 / status] [P02 / status] [P03 / status] ...
Add Independent Room       View Room list             Pagination

Buildings
Search / status / reset, using existing filter conventions

v Building A / status                              Building Detail
  Floors                                             Add Floor
  [Floor 1] [Floor 2 selected] ... OR searchable selector
  Floor paging where needed

  Floor 2                                               Floor Detail
  [201 / status] [202 / status] [203 / status] ...
  Add Room                  View all Rooms on Floor   Pagination

> Building B / status                              Building Detail

Building pagination
```

Independent Rooms and Buildings are siblings under Property. Independent Rooms are never represented as a fabricated Building. Building is the main container; selected Floor content uses spacing and a quiet separator rather than another heavy nested card.

Use existing `PageShell` wide mode, spacing/type roles, semantic colors, `Button`, `RoomStatus`, `SearchableSelect`, state components and pagination. Keep one main heading and existing AppShell/sidebar layout. Use no hard-coded palette, new typography, room pricing, area, occupants, contracts, statistics, node counts, or editing controls in tiles.

Each tile is a native Room Detail link with code and accessible location/status context. Use a list/grid layout without ARIA grid keyboard requirements. Entire tile is one link with no nested controls. Structure never sets `roomPreviewId`.

Building expand/collapse and Detail are sibling interactive elements. The expand button uses `aria-expanded` and `aria-controls`. Keep focus on that trigger when expanding; Floor selection retains focus on its control and announces the updated result region. Creation returns focus to its trigger; missing triggers fall back to the selected section heading.

### Responsive behavior

| Content condition | Behavior |
| --- | --- |
| Desktop, including 1440px viewport | Full-width sections; actions align where space permits; compact responsive Room columns |
| Tablet, including 768px viewport | Vertical sections; controls wrap; Floor selector replaces crowded buttons |
| Mobile, including 375px viewport | Stacked header actions, searchable Floor selector, normally two Room columns; one column when long labels or zoom require it |
| Sidebar expanded/collapsed, zoom or long names | Measure available content width; allow wrapping and reflow; no page horizontal overflow |

Retain visible focus indicators and 44px navigation/touch targets. Status includes text, not color alone. Respect reduced motion and do not rely on hover.

### Section states

Each list has its own loading, background-refresh, retry, empty, no-match, and out-of-range states. A failed independent query does not hide usable Building/Floor data; a failed Floor Room query does not erase the selected location. Use scoped contract-error states for malformed responses. Authority/session failures continue through existing context guards and suppress unauthorized data.

Distinguish “no Buildings”, “no Floors”, “no matching Floors”, “select a Floor”, “no Rooms”, and “page no longer contains results”. Provide a first-page recovery for out-of-range pages. Keep pagination controls usable when the current page is empty but server totals indicate preceding data.

## 6. Contracts, queries and cache ownership

### Request and response validation

- Replace one-way `validLocation` with a shared Room-local pair predicate and Room-local non-empty UUID schema.
- Apply them to create/update bodies and mutation/read responses, including list items; retain nullable enriched-field consistency and expected Property/Room identity checks.
- Add optional boolean `independentOnly` to Room list inputs. Reject true with either location ID before network I/O, including direct adapter calls and crafted URLs.
- Normalize false to omission before key creation and request serialization. Use the same normalized input for both so cache identity cannot diverge from the request.
- Keep Building-only/Floor-only read filters supported. Do not convert contradictory manually entered URLs into a broader query.
- Map `IndependentOnly` to a useful filter error and `FloorId` to the Floor field. Keep nil/empty UUID errors on their corresponding fields.
- Keep `locationMode` out of API bodies and retain exact Int64 string transport.

### Query identity and invalidation

Extend `RoomQueryFilters`, `hierarchyKeys.rooms`, `isRoomFilters` and existing policy tests together. The query-key decoder is operational: `propertyQueryPolicy` and `hierarchyRefreshPolicy` depend on it. A new field accepted by the key builder but rejected by the decoder can escape scoped cancellation/invalidation.

Use existing Building/Floor/Room keys and API clients; independent and Floor Room grids differ by normalized filters, not by duplicate data implementations. Keep infinite selector data under its existing key family and ordinary paginated lists under their existing paginated keys; never share a key between page and infinite-page shapes.

| Trigger | Bounded data loaded |
| --- | --- |
| Structure opens without selection | One independent Room page and one Building page |
| Building expands | One Floor page; selected Building detail when needed |
| Floor selected/deep-linked | Selected Floor identity validation and one Floor Room page |
| Selection outside loaded page | At most the scoped selected-entity detail reads, not a page scan |
| Page/search changes | Only the affected list's page |
| Form opens | Existing selected-identity hydration and on-demand eligible options |

Enable Floor Room queries only after selected Building/Floor scope validation succeeds. Forward abort signals, unmount/gate previous branch observers, and never use previous-branch placeholder data beneath a new heading. A late response may populate only its own scoped cache key.

Use server `totalCount`; show page range and matching total without claiming aggregate Building/Floor Room counts. Do not fetch one count per hierarchy node.

Reuse the current command refresh policy initially. It is broader than a hand-written destination-only invalidation but already covers list membership changes. Ensure independent and Floor queries are recognized by it. After location edits, invalidate both old/new membership and affected summaries through the existing property-scoped policy; do not manually splice a newly created Room into a sorted page.

## 7. URL, navigation and restoration

Keep `tab`, `structureBuildingId` and all existing Room keys. Proposed canonical Structure namespaces:

In Rooms, add one clearly labelled independent-only checkbox in the existing location-filter region, with an applied chip and reset support. Keep Building/Floor controls available: deliberately choosing a location clears independent-only in the same transition. Add an Independent Rooms destination to the existing optional scope navigator, and make its current-state logic distinguish independent scope from unrestricted Property scope. These are location compatibility changes, not a redesign of Room results or filters.

| Owner | URL keys |
| --- | --- |
| Building browse | `structureBuildingQ`, `structureBuildingStatus`, `structureBuildingPage`, `structureBuildingPageSize` |
| Selected Floor | `structureFloorId` |
| Floor browse | `structureFloorQ`, `structureFloorStatus`, `structureFloorPage`, `structureFloorPageSize` |
| Independent Room page | `structureIndependentPage`, `structureIndependentPageSize` |
| Selected Floor Room page | `structureRoomPage`, `structureRoomPageSize` |
| Rooms independent criterion | `roomIndependentOnly` |

Read old Structure Building `q/status/page/pageSize` and Floor `floorQ/floorStatus/floorPage/floorPageSize` as scoped aliases on Property detail only. Canonicalize with replace, preserving valid values. Conflicting old/new values, duplicate values, malformed booleans, invalid/non-empty UUIDs, and invalid pagination produce a local recoverable error rather than a guessed location. Keep existing dedicated Building/Floor list query conventions unchanged.

Update central allowed keys, `validWorkspaceSearch`, route-context guards, Property return validation, Room helpers, legacy Room-list redirects, `structureHref`, `ScopeWorkspaceLinks`, and Audit return tests. New Structure keys are valid only in supported Property-workspace destinations, not arbitrarily copied onto Detail routes. An old Room-list URL can optionally accept `independentOnly` as an alias for `roomIndependentOnly`; preserve existing accepted aliases and explicit validation.

| Transition | Atomic effect |
| --- | --- |
| Select Independent Only in Rooms | Set true; clear Building/Floor, preview and Room page; retain other Room criteria |
| Select Building/Floor in Rooms or scope navigator | Clear independent criterion; reset Room page/preview; Building change also clears Floor |
| Clear Room location | Clear independent criterion and both IDs; preserve unrelated criteria |
| Expand another Building | Set Building; clear Floor browse/selection and Floor Room page; preserve independent and Building page state |
| Collapse Building | Clear Building and dependent Floor state; preserve independent/Building browse state |
| Select another Floor | Set Floor; reset Floor Room page only |
| Page/search Buildings or Floors | Update only that browse state; retain a valid selected entity via hydration/pinned display |
| Independent Room page | Change only independent paging |
| Floor Room page | Change only Floor Room paging |
| Change workspace tab | Preserve supported browse state; remove preview where incompatible |

Preserve page sizes while resetting page numbers within unchanged scopes; changing Building can reset its dependent Floor browsing criteria as a unit. Explicit selections/pages push history; debounced search and canonicalization replace it. Cancel pending old-scope/IME work before applying an explicit selection so a late timer cannot undo it.

“View Room list” from Independent Rooms sets `tab=rooms&roomIndependentOnly=true` and clears location IDs. The Floor link sets Building/Floor and removes independent-only. Both reset Rooms page/preview, preserve valid non-location Room criteria, and carry the current Structure URL as safe return context. Labels should make retained criteria visible through the existing Rooms chips. Explicit scope changes may replace valid location criteria; malformed source criteria require the existing clear-filter recovery.

Building/Floor/Room Detail links carry validated same-Property `returnTo`. Extend Floor-to-Structure links to carry both IDs. Scope identities remain authoritative; reject other-origin, protocol-relative, invalid-route and cross-Property return targets under existing policies.

Add a feature-owned Structure position/focus mechanism following the existing Room position pattern: actor/revision/Property/normalized URL identity, bounded in-memory entries, capture before Detail navigation, restore after matching content and scroll locks settle. Restore originating link/trigger where present; otherwise selected section or results heading. Clear on authority/session changes. Reload restores URL selection/pages, not guaranteed exact pixel scroll.

## 8. Room form and contextual creation

### Explicit local mode

Use labelled native radio choices, Independent and In Building, within the existing Room form. Keep mode in the mounted draft, exclude it from transport, and derive its initial value from a valid response or create context.

**Mode-aware form validation is required in addition to API pair validation.** In Building mode with both selectors empty would otherwise serialize to a valid null/null API pair and unintentionally create an independent Room. Require both controls in that mode before conversion to the API payload. Treat switching into an incomplete mode as an unsaved draft change even while the IDs are empty.

| Entry/change | Result |
| --- | --- |
| Independent section or generic empty context | Independent, both IDs empty/null |
| Floor context | In Building, both IDs prefilled |
| Existing Building-only create context | In Building, Building prefilled, Floor explicitly required |
| Edit null/null | Independent |
| Edit valid pair | In Building |
| Invalid response pair | Contract-error state; no legacy repair path |
| Independent to In Building | Show required selectors; no automatic option selection |
| In Building to Independent | Clear both IDs and stale location field errors; retain unrelated Room fields |
| Building changes | Clear Floor, its option search and stale errors; retain other fields |

Keep create context as an editable starting point under the same Property. If the user changes it, retain the original explorer selection after save and refresh affected lists; do not misleadingly insert the result under its old location.

Reuse active-parent checks, latest-authority checks, version handling, dirty guards, no-op behavior, exact rent handling, single-write locks and saved-read recovery. Preserve the edit source snapshot when background reads change. No automatic concurrency retry or mutation replay.

### A Building with no eligible Floors

Use the existing server Floor filter `status=active` for form options, with bounded pagination/search and selected inactive identity hydration where needed. Do not infer “no active Floors” from a locally filtered first page. An empty search result is different from zero eligible Floors overall.

When no eligible Floors exist, explain that a Floor must be created or activated first. Offer existing `FloorCreateDialog` only with current manage permission and active ancestors. Keep the Room controller/draft mounted; suspend its interactive dialog surface while the child dialog is active, with a single active focus scope. Render sibling forms/portals, never nested HTML forms. On cancel, restore the unchanged Room form. On successful Floor synchronization, refresh eligible options, restore the Room form and focus Floor selection; **do not automatically choose the new Floor**. Provide a direct way to reveal that known newly created option without loading every page. Keep Building and explorer context unchanged.

Implement this handoff as feature-level dialog coordination. Extend existing dialog/form composition narrowly if needed; do not add a second Room draft store or Floor mutation hook. Child validation/conflicts/committed-refresh failure must preserve the Room draft and never cause another Floor POST.

### Completion

Structure Room creates use existing `afterCreate="workspace"` and `onCreated` behavior. Keep the dialog until synchronization permits completion, then restore trigger focus and show a Detail link. Do not add a Structure-specific consecutive-create feature; retain existing Rooms behavior and ensure mode is retained/reset correctly there. Building/Floor creation refreshes its corresponding list and reports the saved entity without automatically changing selection.

## 9. Component and ownership plan

Keep `PropertyStructureWorkspace` as the existing exported integration boundary; replace its internals rather than gratuitously changing consumers. Proposed feature composition:

```text
PropertyDetail
  RoomWorkspace                         existing
  PropertyStructureWorkspace
    IndependentRoomSection
      CompactRoomGrid                   shared presentation
    BuildingStructureList               single-expanded sections
      BuildingHeader
      StructureFloorSelector
      FloorRoomSection
        CompactRoomGrid                 same presentation
    ExistingCreateDialogs
  PropertyInformation                   existing content
```

Use one Structure search parser/transition owner and focused query composition. `CompactRoomGrid` accepts records/links/status and shared paging/state composition; parent sections own filter scopes, permissions and creation. Do not couple it to RoomWorkspace, Quick View, or mutation internals. Split files only at useful ownership boundaries.

Remove Structure imports/state for Building editing and stop rendering `FloorListContent inlineActions`. Inspect all callers before removing the now-unused `inlineActions` branch; keep Building Detail's Floor table and its create flow. Existing Building/Floor/Room Detail management stays where it is.

## 10. Delivery sequence and exit gates

P0/P1 are complete under their historical verification record. P2–P5 are implemented following the user's subsequent authorization, and P6 frontend verification/documentation is recorded in the [current evidence](../../evidence/flexible-room-location-p2-p6-verification.md). Authenticated target-runtime acceptance is a separate outstanding P6 gate; frontend/mock results do not close it.

| Phase | Work | Exit gate |
| --- | --- | --- |
| P0: Baseline | Record current diff, reconcile existing verification, inventory old fixtures and navigation consumers; confirm runtime integration target | Existing work preserved; source-vs-runtime uncertainty explicit |
| P1: Room boundary | Pair/non-empty ID schemas, independent input/normalization, key decoder, error mapping, MSW semantics and valid fixture migration | Contract/adapter/query-policy tests cover all valid and invalid combinations |
| P2: State/navigation | New namespaces and aliases, atomic transitions, selected-ID validation, same-Property return paths, Audit returns and scope links | Reload/Back/Forward and malformed-state tests pass without scope broadening |
| P3: Forms | Explicit mode, mode-aware validation, eligible selectors, draft-safe Floor creation, edit initialization and consecutive-create regression | No invalid write, lost draft, duplicate mutation or stale Floor |
| P4: Explorer | Independent section, single-expanded Buildings, Floor selector, shared compact grid, local states, paging, contextual creation | Complete overview-to-create/detail flow works with bounded requests |
| P5: UX/restoration | Responsive layout, keyboard/focus, position restoration, off-page selection, long names, rapid/IME transitions | Browser scenarios pass at target widths and actual available content widths |
| P6: Verification/docs | Focused then full checks, documentation migration, authenticated target-backend acceptance | Separate frontend and release gates satisfied; no historical evidence presented as new execution |

P1 precedes any working Independent Rooms UI. Build state helpers before binding the full explorer. Keep changes reviewable by phase, but do not leave a publicly usable intermediate form that can send invalid locations or an explorer against an unsupported runtime backend.

## 11. Expected file impact

All paths below are relative to the frontend root unless explicitly marked Backend (read only).

| Files/area | Planned responsibility |
| --- | --- |
| `apps/src/features/properties/api/room-contracts.ts`, `room-queries.ts` | Paired response/write validation, non-empty IDs, list input and request normalization |
| `apps/src/lib/query-keys.ts` and tests | Normalized Room filters and key decoding/cancellation/invalidation |
| `apps/src/features/properties/lib/room-list-scope.ts`, `room-workspace-transitions.ts` | Independent criterion and atomic Room filter transitions |
| `apps/src/lib/property-workspace-search.ts` | Allowed namespaces, compatibility parsing and validation |
| `apps/src/features/properties/lib/property-navigation.ts`, `components/scope-workspace-links.tsx` | Detail/Structure/Rooms/legacy handoffs and safe returns |
| `apps/src/config/audit-navigation.test.ts` and relevant Audit helpers if needed | Verify shared new allowed keys do not weaken safe Audit returns |
| `apps/src/features/properties/components/room-form.tsx`, `room-controls.tsx`, `hooks/use-room-form.ts` | Local mode, validation, fields and draft-safe Floor create entry |
| `apps/src/features/properties/hooks/use-room-locations.ts`, `use-hierarchy-location-pages.ts` | Scoped active option input/metadata while preserving read selector behavior |
| `apps/src/features/properties/components/room-filters.tsx`, `room-list-section.tsx`, `room-scope-navigation.tsx`, `hooks/use-room-filters.ts` | Independent filter, clear/reset/chips/context, create defaults and scope navigator transitions |
| `apps/src/features/properties/components/property-structure-workspace.tsx` plus focused new components/hooks/helpers | Explorer, bounded queries, selected identity, shared Room grid, paging and restoration |
| `apps/src/features/properties/components/floor-list.tsx` | Remove obsolete inline management branch only after caller audit; preserve Detail Floor list |
| Existing Building/Floor create form/dialog hooks, if necessary | Narrow handoff/recovery completion hooks; reuse commands |
| `apps/src/testing/mocks/room-handlers.ts`, fixtures and relevant Vitest/Playwright suites | New contract semantics, remove old valid Building-only fixtures, new explorer acceptance |
| Integration, UI contracts, surface inventory, documentation index and new verification record | Current behavior, URL ownership, superseded Structure workflow and evidence boundaries |

Do not broadly refactor shared controls, Property information, Room results, Quick View, audit presentation, or navigation architecture. Extend shared primitives only when a demonstrated feature requirement cannot be composed locally.

## 12. Verification and measurable acceptance

### Contract and mocked integration

- Null/null and non-empty/non-empty pass create/update/mutation/read validation. Building-only, Floor-only, nil UUID, empty string and malformed UUID fail at the proper boundary.
- A single invalid item causes a page contract error; there is no silent row removal or null repair.
- True independent filter reaches the wire; false/omission share a key and unrestricted semantics. Contradictory filters cause zero list requests.
- MSW filters independent Rooms before count and slicing, rejects malformed booleans and contradictory filters, and validates writes separately from read-filter semantics.
- New Room keys participate in actor/revision/Property invalidation and cancellation. Property switches and permission loss cannot render previous-Property data.
- Test adapter and mock behavior using independently specified expected request/response cases, not solely shared production validators that can repeat the same bug.

### Forms and recovery

- In Building mode with both fields blank cannot submit as an independent Room; either missing field produces an actionable error.
- All mode/Building/Floor transitions preserve unrelated values and clear invalid dependent state.
- Active Floor discovery works when the active Floor is beyond the first unfiltered page; no-Floor and no-search-match states differ.
- Floor create success/cancel/error/conflict/refresh failure preserves Room draft and focus; success requires deliberate Floor selection.
- Duplicate clicks, Enter, stale versions, access changes and uncertain writes retain existing protections. Saved-refresh retry performs reads/invalidation only.
- Rooms Quick View edit/lifecycle and “Save and add another”, including explicitly cleared independent location, continue to work.

### Explorer and navigation

- Initial Structure load makes no descendant fan-out. Opening one Building reads only its Floors; selecting one Floor reads only that Floor's Room page.
- Exactly one Building is expanded; rapid switches and late responses never show old Rooms under a new heading.
- Selected identities outside filtered/paginated pages resolve without scanning pages; hidden/mismatched identities expose scoped errors and clear-selection recovery.
- Independent/Floor/Building pagination remains independent, uses server totals, and handles an emptied/out-of-range page.
- Building/Floor/Room Detail links retain Structure selection/pages on Back and explicit return. Floor Detail entry reopens the right selected Floor.
- “View Room list” applies the intended scope atomically, clears incompatible independent/location state, retains valid unrelated criteria, and exposes active filters.
- No Edit/lifecycle entry, management menu, Quick View trigger, pricing or tenant/contract detail exists inside Structure content.
- Keyboard expansion/selection/navigation/dialog close works without nested interactive elements. Origin focus or a meaningful fallback is restored.
- 375/768/1024/1440px browser checks include sidebar states, long identifiers, actual content width, reduced motion and reflow. Report simulated reflow separately from real zoom/screen-reader checks.

### Repository checks

Run focused affected Vitest suites and focused Chromium scenarios first, then from `apps`:

```text
yarn check-types
yarn lint
yarn check-boundaries
yarn test:ci
yarn playwright test room-browsing room-workspace room-quick-operations room-scope-navigation hierarchy-workflows property-workflows compact-property-modals modal-consistency form-validation-layout properties-ui-consistency --workers=2
yarn build
git diff --check
```

Add new Structure/Flexible Location browser suites to that selection. Run existing documentation-link validation using the repository's actual workflow; do not invent a script name. Preserve historical evidence and add a dated current record. Existing tests that assert inline Structure editing or valid Building-only Rooms must be rewritten for the approved behavior, while preserving coverage of Detail commands and valid Building-only list filtering.

### Release gate

Verify the actual target runtime exposes `independentOnly` in OpenAPI, has the paired-location migration applied through the backend deployment process, and implements the contract with authenticated scoped reads/writes. Include more than one page of mixed independent/located data to verify filtered totals and pagination; test authorized and unauthorized access, invalid pairs, active-parent rules, and concurrency on approved isolated data.

Local backend source and mock passes cannot satisfy this gate. An older runtime may ignore an unknown filter and return all Rooms. Do not release Independent Rooms against that runtime and do not hide incompatibility with client filtering. Backend/database changes remain outside this frontend task.

## 13. Risks and unresolved evidence

| Risk | Mitigation / required evidence |
| --- | --- |
| Dirty checkout has valuable earlier work | Preserve it; compare scoped diffs and baseline before any implementation; no reset/revert |
| New filter absent from key decoder | Extend decoder/policies in the same phase as list schema and tests |
| Pair rule incorrectly applied to read filters | Keep separate read-input and write/response validation contracts |
| All-zero UUID passes shared validator | Room-local non-empty validation; avoid unrelated global behavior changes |
| New local mode maps incomplete selection to null/null | Mode-aware required validation and dirty semantics before payload conversion |
| Existing mocks conceal server incompatibility | Independent expected-case tests plus target-runtime release gate |
| Selected Building/Floor outside a page disappears | Scoped detail hydration, labelled pinned state and local recovery |
| Floor creation loses Room draft or breaks focus | Mounted controller, one interactive modal scope, sibling forms and browser coverage |
| New URL keys break return/Audit routes | Update central allowlists, aliases and all transition consumers together |
| Historical UI contracts contradict new explorer | Update current UI records and mark earlier behavior superseded without rewriting historical results |

The Quick View interpretation and Floor-selector threshold are implemented as described: existing Rooms Quick View commands remain, while Structure links open Detail; at most six fitting, unfiltered Floors use segmented buttons, otherwise server search and pagination apply. P0 observed an older runtime without `independentOnly`. During P2–P6 verification, the configured backend became unreachable; the user will make the local backend and isolated Room dataset available. Runtime migration state and authenticated live acceptance remain unverified. No backend/database change is included.
