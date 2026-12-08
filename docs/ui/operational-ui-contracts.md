# Operational UI Contracts

**Status:** Gate U4 baseline, 2026-09-26.

## Page-system contract — 2026-10-10

[DESIGN.md](../DESIGN.md) and the [page-pattern handbook](page-pattern-handbook.md)
now govern page composition. This document retains filter/query ownership and
per-list responsive decisions. The [surface manifest](page-surface-inventory.md)
records destinations; PS-0 coverage does not mean runtime pages are migrated.

New target layouts use one shell-owned heading/gutter/width contract: lists are
fluid, detail/complex editors wide, focused forms narrow, and reading content
prose. Creation belongs in page actions; filters/search belong beside results;
item actions name their target. Every create and edit page submits from a single
sticky footer, superseding the existing role top-submit placement. Keep native submit semantics,
pending/disabled explanations and focused content clear of sticky UI.

The Users responsive record below retains the tested D2 baseline. The Users
reference journey now adds unified Account/Access presentation, separate writes,
mounted drafts and shared revision recovery. See [Users verification](../evidence/page-system-users-verification.md).
The A01 list contract remains unchanged; no new filters or bulk writes are added.

Users list now uses a fluid PageShell with page-scoped creation and content-scoped
server search. No matches, out-of-range pages and invalid page queries have distinct
recovery states. The account workspace uses a wide PageShell, read-first facts,
bounded inline profile editing and existing security dialogs. Only the active tab
exposes its form footer; the inactive mounted panel is hidden and inert. Reference
browser coverage checks 375px and 1440px layouts with synthetic data.

The [User Detail layout refinement](../evidence/user-detail-layout-verification.md)
consolidates identity/status, separates actual target access from administration
scope, aligns Account/security sections and Property/role selectors, and keeps
assignment permissions mounted under native disclosures. Independent writes,
draft/revision guards and API contracts remain owned by their existing modules.

## Operational filters

`OperationalFilters` owns only `q`, `propertyId`, `status`, `from`, and `to`.
It clears `page` whenever one of those values changes, and its reset action
removes only those owned keys plus `page`. Any unrelated query parameter stays
owned by the enclosing route or feature.

The component does not fetch data, interpret business statuses, or establish a
global search. A feature decides which supported controls to render and maps the
resulting URL query to its released API contract.

There is currently no production feature consumer; the component is demonstrated
in Storybook only. Its keys do not define Audit semantics. Audit A2 uses its own
explicitly applied filter form and validated URL helpers against the released
cursor contract. Do not substitute generic page-number filters for that workflow.

## Audit history - A2 responsive record (2026-10-22)

| Field | Decision |
| --- | --- |
| Screen and API | `/app/audit` and `/app/audit/:eventId`; scoped summaries, actor directory, metadata, and dedicated event detail. |
| Small screens | Retain essential columns inside the shared keyboard-scrollable table region at every width. Detail facts stack below xl. Page-level overflow is prohibited. |
| Essential information | Time (UTC+07:00), actor, action, resource, scope, outcome, reason code, and shared detail links. Known current actor/context names have explicit ID fallbacks; no fabricated names or per-row domain enrichment. |
| Filters | Primary period/action/actor/outcome controls precede custom dates. Action and advanced resource type use shared SearchableSelect with label/code search; no manual code-entry action. Existing historical codes from URLs remain selected even when absent from metadata. Resource target, actor kind, reason, workflow and limit live under Advanced Filters with a draft count; UUID entry requires a separate technical disclosure. Local edits require Apply and show an unapplied-change indicator. Apply is disabled when unchanged or busy. Clear is disabled when busy or when neither draft, committed optional criteria nor validation errors differ from the investigation baseline. Chip removal commits immediately and restores focus. Reset clears local drafts/errors even when the URL is unchanged, retaining entry target/period; clear-target returns to central history. Refresh sits at the right of the results summary above the table. No redundant global-scope caption appears above filters. |
| Traversal | Previous uses visited pages; Next sends an opaque cursor; Refresh starts a new search. No page counts, random jumps, polling, focus/reconnect refetch, or persistent result storage. |
| Accessibility | Labelled shared Select/inputs and searchable combobox/listbox controls, inline errors and first-invalid focus, dropdown/actor-popover keyboard and focus return, chip-removal focus, named table/results regions, cursor focus, polite updates, and native detail links. Main actions retain leading Lucide icons and visible text; Apply is the only filled primary action. |
| Scope and recovery | Session/context gate precedes Audit reads. Scope/revision changes replace the investigation and clear local state; authorization failures hide evidence. Actor errors remain local except authorization failures. |
| Evidence | [Audit evidence](../evidence/audit-api-integration-verification.md); mock Chromium layouts at 375/768/1440px. A dark OS preference keeps the existing single light theme. This is not live/backend or complete WCAG evidence. |

## DataTable responsive decision record

Audit detail's Access cells retain the shared table with top-aligned, equal-width Before/After
columns. Business facts use separate Property/code, Role and grant lines; current-name qualification
appears once. Resolved IDs/keys move into one native technical disclosure, while unavailable names
and unknown capabilities retain their only traceable fallback. Event navigation resets the disclosure;
authority/loading guards hide all evidence. See the
[presentation contract](../integration/audit-neutral-references.md) and
[verification record](../evidence/audit-change-cell-verification.md).

Every released list screen must add a completed record before it uses
`DataTable`:

| Field                   | Required decision                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------------------- |
| Screen and API contract | Name the screen and released list/query contract.                                                     |
| Small-screen strategy   | Choose horizontal scroll, selected essential columns, or a feature-specific alternate representation. |
| Essential information   | Identify the cells and row action that remain usable at the smallest supported viewport.              |
| Accessibility           | State table caption/label, action label, keyboard path, and focus behaviour.                          |
| Evidence                | Link focused tests, story state, and any browser verification.                                        |

At historical Gate U4 no business list screen was released. Later screen-specific
records below add evidence without moving business decisions into the table primitive.

## Room browsing — refinement record (2026-10-29)

| Field | Decision |
| --- | --- |
| Screen/API | Property All rooms tab, embedded Building/Floor Room sections; existing Property-scoped Room list API |
| Navigation | Default `tab=rooms`; `tab=structure` provides Building/Floor traversal. Building lists all descendant Rooms; Floor lists only its Rooms. Detail Back restores the source tab and independent filters. |
| Small screens | Compact Room cards below lg; shared DataTable from lg. Both use one query and shared pagination. No page-level horizontal overflow. |
| Essential information | Code/type, location, status badge, exact VND rent, area, capacity, nullable occupant-count availability, explicit Room detail link |
| Controls | ContentActionBar, shared inputs/status Select, SearchableSelect for location, Checkbox, secondary reset/retry, shared pagination. Advanced criteria are disclosed with an active count. |
| Accessibility | Labelled inputs/comboboxes, native details disclosure, keyboard selectors, inline form errors, shared focus restoration and pending dismissal guards; only the visible responsive results participate in interaction. |
| Evidence | [Room browsing verification](../evidence/room-browsing-refinement-verification.md); mock-backed browser evidence is separate from live acceptance. |

## Users account list — D2 responsive record (2026-10-09)

| Field                   | Decision                                                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Screen and API contract | `/app/users?scope=all`; A01 GET `/api/v1/users`, server-side `search`, `page`, `pageSize=20`. U02 is called only after opening account detail.                                                                                       |
| Small-screen strategy   | Shared keyboard-scrollable table wrapper; retain the complete essential projection, without page-level horizontal overflow. No unsupported status/role filters or current-page-only search.                                          |
| Essential information   | Display name, Owner indicator when applicable, account activity, and labelled account-detail link. Login and assignments are detail-only fields.                                                                                     |
| Accessibility           | Table label `Danh sách tài khoản`; action `Xem tài khoản {displayName}`; shared keyboard scrolling, visible focus, and 44px actions. Search has a visible label. Back from detail validates and restores global search/page context. |
| Evidence                | `apps/e2e/administration-foundation.spec.ts`, `apps/e2e/users-workflows.spec.ts`, `apps/src/app/__tests__/users-workflows.test.tsx` and `apps/src/app/routes/app/users/*.test.tsx`; see [D2 verification](../evidence/administration-users-verification.md).                                |


## Access lists — D3 responsive record (2026-10-11)

| Field | Decision |
| --- | --- |
| Screen and API contract | `/app/access` in explicit global/P scope. A01/A08 server search/page; A04/A11 complete unpaginated role lists. Role name/status filters run locally over that complete response; no unsupported API parameters. |
| Small-screen strategy | Reuse the keyboard-scrollable DataTable wrapper and fluid PageShell. Labelled Role search and shared Select status controls share one row with matching 44px minimum heights; avoid page-level overflow. |
| Essential information | User/member display name, Owner indicator, account activity and labelled access link; role name, shared/local ownership, activity, capability count and labelled role link. |
| Accessibility | Existing table labels, visible filter labels/focus and 44px actions. Validated detail return retains scope/tab/search/page and role status. |
| Evidence | Existing Access pattern/integration and Role layout browser suites plus `access-d3.spec.ts`; [D3 verification](../evidence/administration-access-verification.md). Native zoom and live backend enforcement remain separate gates. |


## Property directory and nested Building list — 2026-10-11

| Field | Decision |
| --- | --- |
| Screen and API contract | PR-01 directory uses S05 GET Properties; Property detail uses S06/A07 and M05 GET Buildings scoped to P. Server `search`, `status`, `page`, `pageSize` map from owned URL keys `q`, `status`, `page`, `pageSize`. Default 20; supported range 1–100. |
| Small-screen strategy | Shared focusable horizontal table wrapper; full code/name/status projection retained. Property address may scroll horizontally inside the table. Page itself must not overflow. |
| Essential information | Property code/name is the labelled 44px detail link; status is textual. Building rows expose code/name/status and scoped detail links; eligible creation is a section action. |
| Accessibility | Table labels `Danh sách khu trọ` / `Danh sách tòa nhà`; visibly labelled search and shared Select status controls; shared pagination and keyboard scrolling. Dialogs use labelled fields, inline errors and first-invalid focus; the draft guard protects navigation and context switches; idle create/edit modal dismissal discards immediately. |
| State/ownership | Directory ignores Header selection and retains remembered Property. Nested routes validate path/query scope. Filter edits reset page, reset removes only owned filter keys. Invalid, empty, no-match, out-of-range, loading and retry states are distinct. Creation is global; selected facts/Building queries use actor and P keys. |
| Evidence | [Property verification](../evidence/property-management-verification.md); browser journeys at 375/768/1440px with synthetic MSW state. Real-backend acceptance remains pending. |


## Building and Floor hierarchy — 2026-10-11

| Field | Decision |
| --- | --- |
| Screen/API | Property detail lists Buildings (M05); Building detail lists Floors (M11). Both use server `search`, `status`, `page`, `pageSize` through owned URL keys, with default 20 and range 1–100. Entity detail uses M06/M12. |
| Small-screen strategy | Shared keyboard-scrollable table container retains full essential columns. Building: code/name link and textual status. Floor: code/name link, textual status and nullable order. Internal table scrolling is allowed; page-level overflow is rejected. |
| Ordering | Preserve backend normalized-code then ID ordering; display order is a nullable fact, not an invented client sort. |
| Context/return | Parent pages own child list filters. Native labelled detail links carry a validated return location for their immediate parent; return restores search/status/page. No broad fan-out reads or synthetic child counts. |
| Commands | Parent section owns eligible Create action. Details expose bounded edit/lifecycle dialogs. Compact create/edit dialogs focus on inputs; immutable codes remain read-only. Editing/create requires active ancestors, while lifecycle distinguishes deactivation from reactivation. |
| Validation/recovery | Blank order sends null; invalid, fractional, negative and out-of-int32 values focus inline errors without writes/toasts. Equivalent numeric text is unchanged. Accepted versions remain isolated from background facts; reload/discard is explicit. Failed target/parent reads suppress writable entry actions, while mounted drafts retain recovery. |
| Accessibility | Labelled table/search/status/pagination, 44px links/actions, keyboard entry, dialog focus containment/return and immediate idle create/edit dismissal. Parent links, explicit stale-data reloads and Header scope changes retain the draft guard. |
| Verification | [Hierarchy acceptance](../evidence/hierarchy-frontend-acceptance.md): 375/768/1440px journeys, read-only navigation, conflict preservation, keyboard discard/focus and 200% equivalent reflow at 720 CSS px / DPR 2. Native browser zoom controls and screen-reader certification are outside this automated evidence. |

### Detail presentation — 2026-10-12

Property, Building and Floor details retain the shared PageShell header and actions.
Feature-local presentation helpers compose Card and PageSection for bordered fact
sections, with semantic description-list rows. Information and overview/structure
cards use a 3:2 split with equal heights from `xl`, stack at natural heights below
that breakpoint and wrap long values. Grid stretching follows the taller card's
content without fixed heights or clipping.
The existing Ocean Blue tokens and white workspace remain the visual authority.

Buildings and Floors retain their existing queries, columns, filters and pagination.
The existing result-count badges remain removed. Each row keeps its named entity
link and adds an icon-only Eye action with a shared `Xem chi tiết` tooltip,
an entity-specific accessible name and the same parent-list return context. The
44px square target has a focus ring and a short underline beneath the icon on
hover or keyboard focus. The Property directory
uses the same action helper. Failed cached reads hide the table until recovery.
Search/status controls align when space permits and stack on small screens; their
44px targets are preserved, and status dropdowns reuse the shared Select. Filter styling also
applies to the Property directory.

Floor detail has facts and parent links, with no child table. The Property room
limitation is an informational callout and still states that room management is
unsupported. There are no additional metrics or business capabilities. See [detail UI verification](../evidence/hierarchy-detail-ui-verification.md).


### Properties controls and navigation — 2026-10-12

- The Property switcher uses the shared Select without search or pagination
  controls. It loads all accessible records through existing S05 pages (100 per
  request), deduplicates IDs, and retains selected scope, authorized All scope,
  inactive labels, fixed directory/global scopes and the unsaved-change guard.
  Loading/empty/error messages are exposed in the option panel; explicit retry
  is outside the options after dismissal.
- Properties PageShells opt into `breadcrumbCollapse="leading"`. Home is shown
  when the trail fits. Available-width measurement moves earliest ancestors into
  a leading, keyboard-accessible nonmodal menu; the nearest parent and current
  page remain when possible. Current labels may wrap on narrow screens. The
  default breadcrumb presentation for other modules remains unchanged.
- Header actions pair decorative icons with short visible text and descriptive
  accessible names. Deactivation uses the destructive tone; reactivation uses
  the additive `PageAction.tone="success"` in direct and overflow presentations.
  Permission checks, confirmations and mutation handling are unchanged.
- Shared PageActionBar overflow menus use `modal={false}` so background scrolling
  remains available. Escape/focus restoration and outside dismissal retain shared
  Radix behavior. Modal dialogs keep their existing behavior.


### Compact Properties forms and delayed filters — 2026-10-12

Property, Building and Floor list-level Create actions open feature-local modals
with the existing Plus action presentation and authorization. Direct `/new` routes
remain supported. An authoritative creation followed by a successful refresh closes
the modal on its current list, retaining filters, pagination and scroll. A committed
write with a failed refresh keeps recovery available without resending creation.
The Floor create modal remains mounted when a parent Building refresh fails; stale
list content and new entry actions stay hidden until that read recovers.

Idle create/edit/lifecycle dialogs close through Cancel, X, Escape or an outside click without
a discard prompt. Reopening resets inputs. Saving and explicit recovery block
all dismissal paths. Navigation/context-switch guards, explicit stale-data reload
approval, lifecycle reasons and lifecycle confirmations remain in place.

The feature-local layout composes the shared `FormDialog` frame over Radix Dialog.
Width is the viewport minus 32px, capped at 768px; height is capped
at `100dvh - 32px`. The title/close control and footer stay visible while the body
scrolls. Suitable short inputs share two columns from `sm`; address and description
span both columns. Parent summaries, immutable-code hints and permanent validation
instructions are removed. Focus remains contained and returns to the opener, or a
page control when the opener is no longer mounted.

Users security/password dialogs and Access business confirmations use the same
frame, body/footer spacing, idle dismissal and busy-state policy. User Detail
omits creation/update metadata and redundant technical session descriptions.
Own-password changes retain current-password validation and mandatory login after
success; administrative resets retain reason/explicit confirmation and target
revision checks. Both reuse the `new` variant of `PasswordFields`; onboarding uses
its `initial` variant. Password change/reset confirmation buttons use the primary
blue variant; account deactivation remains destructive. All password inputs use
the shared visibility control directly.
Login and onboarding reuse `PasswordField` as well. Password fields do not reserve
blank validation rows; actual errors remain associated, visible and focusable.
See [modal consistency verification](../evidence/modal-consistency-verification.md).

Search text updates immediately and applies its URL-backed filter after 350ms of
idle typing. IME composition postpones application until composition ends. Status
remains immediate and preserves a pending draft. Reset, pagination navigation,
external URL changes and unmount cancel obsolete timers. Reset clears the draft and
applied filters and includes a decorative FilterX icon beside its existing label.

Submission retains all existing constraints and first-invalid focus. Local and
server field errors use Vietnamese, including the shared notification path, with a
field-specific fallback for unknown server wording. Invalid values send no writes.
See [detail UI verification](../evidence/hierarchy-detail-ui-verification.md).

### Audit detail page and contextual links (2026-10-22)

Event links open `/app/audit/:eventId`. The detail uses the shared wide PageShell,
breadcrumbs and back action. Card/PageSection groups present event facts and
historical actor access in a 3:2 grid from xl, with natural stacking below it.
A full-width field/before/after table precedes business reason, related
investigations and technical identifiers. Labels use metadata with raw-code
fallbacks; redacted, absent, empty-string and minimized values remain distinct.

A shared route session retains applied filters, cursor traversal, actor labels,
list scroll and initiating-link focus between list and detail. A direct detail
URL makes no list request. Legacy query links redirect to the canonical path.
Property switching from either page clears investigation state and opens the list.
Detail authorization loss hides the whole investigation, including a cached list.

Property history remains Property-wide for seven days. Building/Floor and local
Role history target the exact resource for all recorded time. Shared Role and
global User history require active global Audit authority. User target history
and actor activity have separate labels. No Room history entry is introduced.

Current verification is recorded in the [Audit evidence](../evidence/audit-api-integration-verification.md).
Earlier sheet/focus-trap evidence is historical and does not certify this page.
Authenticated live acceptance remains a separate gate.


### Shared date-time picker (2026-10-23)

`components/ui/date-time-picker` combines the shared editable InputField with a
custom Radix Popover calendar and a right-hand panel with independent hour/minute scroll columns. Calendar surfaces
use existing ocean/semantic tokens, radii, focus rings and 44px day/action targets.
Use a Monday-first Vietnamese calendar, one roving day focus target, arrow keys,
Home/End, PageUp/PageDown (Shift changes year), Escape dismissal and trigger focus restoration. Month
navigation alone must not change the selected value. Bound the popup to available
viewport height/width and keep it scrollable.

The controlled value is a local `YYYY-MM-DDTHH:mm` wall-clock string. The optional
`timeZone` determines the initial calendar date when no value is selected; it does
not convert values. Audit supplies `Asia/Ho_Chi_Minh` and retains conversion,
exclusive-end validation and explicit Apply in its existing adapters. Day changes
preserve time; the popup stays open for time editing. Xong dismisses the popup and
does not submit Audit filters. The editable native datetime field remains available
for direct entry; its segment format follows the browser locale. The popup calendar
is custom styled. The shared wheel dependency is isolated as described below;
no timezone provider is required.


The calendar header opens month and year selection views. Years are browsed in
12-year pages; choosing a year leads to month selection, then day selection.
Browsing never commits a date, and month/year transitions clamp focus to a valid
calendar day. Hour choices cover 00–23 and minute choices 00–59 without rounding.
The main date-time field retains direct typing. Hôm nay selects the configured
zone's current date and preserves time (00:00 when empty); Bây giờ selects both
current date and minute-precision time. Both update drafts only and keep the
popover open. Today's day is marked independently from the selected day.


For compact date-time layout, cap the desktop popup at 468px and the viewport
width minus 16px. From sm, place calendar left and an 8rem time panel right, with
an internal separator. Time columns use compact 192px drums and retain 44px selection targets;
select values without scrolling the page. Arrow,
Home/End and PageUp/PageDown keys select within the focused time list, without
carrying into another hour/date. Below sm, use keyboard-operable Ngày/Giờ tabs
instead of squeezing both panels; Today returns to the date panel. Keep one shared
footer and preserve current values on panel changes. Layout is informed by Ant
Design DatePicker/TimePicker and MUI X calendar/clock separation; BHMS retains its
own components, tokens, non-modal popover and API behavior.


### Direct reference wheel integration

Use the shared WheelPickerWrapper and WheelPicker as a thin styling/form adapter
around @ncdai/react-wheel-picker 1.2.3. The official group, CSS, geometry, default
visible count, row height, drag sensitivity and scroll sensitivity own interaction.
Audit enables infinite clock columns independently. Customize only semantic color,
font weight, radius and focus presentation. Do not intercept gestures or replay keys.

Keep labels, errors, inert disabled state, canonical semantic options and pending
value reads in the adapter. Use internal primitive state to avoid the installed
version's stale controlled setter; reinitialize only for external value/panel changes.
Reduced motion uses scroll sensitivity 100 and drag sensitivity 30 via the
library's public props for short bounded settling (about 100ms for one wheel step), retaining library geometry and direct drag feedback. It is
not a promise of zero animation frames. No custom reduced-motion engine is used.
Keep timezone, validation, Today/Now and explicit Apply outside this adapter.

## Property Room workspace — 2026-10-29

Property uses Rooms/Structure/Information modes. Rooms prioritize selected location,
search, status, dependent Building/Floor selectors and a paginated table/cards. The
only summary is the authorized filtered response total, labelled matching Rooms;
page-local data never supplies inventory/status aggregates. Structural metadata is
available through Information and collapsed native disclosures on detail pages.

Structure now uses the 2026-10-30 explorer described below, superseding its former
Building/Floor management tables and inline edit/lifecycle actions.
Selected nodes resolve independently of list pages. No selection is inferred from the
first result. Unknown/revoked branches show recovery without selecting another branch.

Configuration Building/Floor routes remain shareable. They expose View rooms and Manage
structure; they no longer mount Room queries. Intentional scope transitions retain valid
Room criteria. Conflicting legacy fixed-scope criteria require explicit clearing.

Workspace Room creation closes in place after reads/invalidation succeed and provides a
View room link; direct create pages retain detail navigation. Post-commit recovery only
retries reads. Room identity, lifecycle, rent precision, authority and accepted versions
remain governed by the current contracts. Null occupants remain unavailable.

Read-filter location options load only when opened, 50 per page, with debounced server search and
explicit Load more/retry. Form options request active parents; eligible Floors load after
Building selection to distinguish no eligible Floors from a search miss. Selected labels use scoped detail reads. Lists retain server
code ordering even when Floor displayOrder is edited.

Browser history records explicit selections; typing replaces the current entry. Room
list scroll, horizontal position and row focus restore on return using up to 20
actor/access-revision scoped in-memory entries. Reload reconstructs committed URL state;
exact reload scroll and automatic cross-module workspace recall are not guaranteed.

See [workspace verification](../evidence/room-workspace-verification.md).

### Phase 3 navigation and quick operations

Keep the Room filters as the default. Optional Vị trí navigation uses native disclosure
buttons and scope links, not an incomplete ARIA tree widget. Open only one Floor branch;
fetch 50 locations per page and keep Load more/retry in the branch. The desktop rail has
its own bounded scroll area; below xl use a labelled Sheet. Never infer a parent for a
legacy floor-only filter, manufacture direct-only scopes, or label hierarchy counts as Rooms.

Room-code links still open the full detail page. Xem nhanh uses validated roomPreviewId
on the Property Rooms URL. Preserve the background query and commit pending text atomically.
Drawer read/edit/lifecycle modes share one Sheet and the existing RoomForm/controller.
Close after direct/reloaded entry replaces preview state; verified list-origin close may
use Back. Browser navigation retains current dirty/busy guards, while normal modal
dismissal retains its discard policy. Return focus to the originating quick action, or
results if it disappeared; wait for scroll-lock release before position restoration.

Lưu và tạo tiếp belongs only to workspace creation. Ordinary submit remains the Enter
default. Keep one dialog/form, preserve committed-write protection through synchronization,
then clear identity/code and explicitly retain the last saved location/type/area/rent/
capacity/initial status. Failed or uncertain synchronization cannot begin a new draft or
repeat POST. Reload opens read mode; local expansion/editor mode is not persisted.

See [Phase 3 evidence](../evidence/room-workspace-phase-3-verification.md).

### Flexible location and Structure explorer — 2026-10-30 (original increment)

The refinement below supersedes this section's numbered pagination, solid segmented
Floor controls, fixed viewport column counts and inline success banner presentation.

Structure contains an independently paginated Independent Rooms section and a single-expanded
Building list. Only the open Building loads Floors; only the selected Floor loads its Room page.
Selected off-page identities use scoped detail reads. Both Room sections share compact native
Detail links showing code and status. No pricing, management menu or Quick View appears there.
Creation uses existing commands and closes in place after synchronization, retaining selection
and providing a Detail link even when the result falls outside the current page/filter.

Floor selection uses segmented buttons only for at most six unfiltered Floors that fit the
measured content width; otherwise it uses server search, status and independent pagination.
Opening the selector retains that widget for the mounted branch. Empty/error/retry/out-of-range
states remain local. The minimum browser viewport is 375px; simulated narrow reflow is separate
from actual zoom or screen-reader acceptance.

Canonical URL state is `structureBuildingQ/Status/Page/PageSize`,
`structureFloorQ/Status/Page/PageSize`, `structureBuildingId`, `structureFloorId`,
`structureIndependentPage/PageSize` and `structureRoomPage/PageSize`. Valid legacy `q/status/page/pageSize`
and `floorQ/floorStatus/floorPage/floorPageSize` aliases normalize with replace. Conflicting,
duplicate or malformed state exposes recovery. Branch changes clear dependent selections/pages
without changing independent pagination or Room criteria. Same-Property Detail/Audit returns
preserve validated state. Bounded actor/revision-scoped memory restores Structure focus/scroll;
reload reconstructs URL selection and pages.

Rooms adds `roomIndependentOnly=true`, its filter chip and scope-navigation entry. Selecting
it clears Building/Floor; selecting a location clears it. Scope handoffs reset Room page/preview
and retain other valid criteria. False is equivalent to omission.

Room forms explicitly choose Independent or In Building. Independent clears both IDs; In Building
requires both active parents before submission. Mode/location changes preserve other fields.
Floor creation retains the mounted Room draft and one interactive modal; cancel/save restores
Floor focus without automatically choosing the new Floor. Quick View uses the same Sheet.
Committed Floor refresh recovery performs reads, never a repeated POST.

See [current verification and live prerequisites](../evidence/flexible-room-location-p2-p6-verification.md).

### Minimal Structure refinement — 2026-10-30

Structure uses compact bounded-width Room tiles with textual status and a matching dashed
Add tile. There is one Room-create action per grid. Quiet Building separators and one
Floor-navigation area replace nested cards and repeated visual headings. Small complete
Floor sets use underlined native buttons; larger/filtered sets use the existing searchable
selector with bounded Load More. Floor selection, Detail and creation remain distinct.

Independent Rooms, Buildings, Floors and selected-Floor Rooms use explicit progressive
loading through existing scoped APIs and separate infinite-query keys. Each request reads
20 records; append retains current items. There are no numbered pages, range totals or
page-count footers in Structure. Server filters, inactive markers, active criteria and
local retry/recovery remain available. Later authorization failure hides protected cache data.

Legacy page URLs select one bounded anchor and can load earlier records explicitly.
Load More does not add browser-history entries. Retained query pages support Detail return
focus/scroll; reload or expired cache reconstructs scope and anchor, not full appended depth.
Creation retains existing commands/dialogs. Global operation feedback owns success; a quiet
contextual saved-item Detail link provides navigation without a repeated success sentence.
Structure alone may use fluid PageShell width. Rooms and Detail remain unchanged.

See [refinement execution and limitations](../evidence/minimal-structure-refinement-verification.md).

### Structure final polish — 2026-10-30

The redundant Structure heading is removed. Add Building shares a compact Building search
toolbar with a status Filter Popover, active status and clear action. Other hierarchy lists
keep their default filter layout. Structure action/link typography is standard body/control size.

Room tiles show code, type and status in stable regions. Add tiles share their geometry and
interaction tokens. Type is secondary, limited to two lines; full code/type is available on
hover/focus through the existing Tooltip. Neutral missing-type display does not relax the API.

Small complete Floor sets use shared Tabs with manual activation; large or filtered sets
retain searchable progressive loading. A successful unfiltered count of zero renders only
a concise empty state and eligible Add Floor. Filtered misses retain clear-filter recovery;
loading/errors do not imply emptiness. Established search controls stay mounted during reads.
Return focus uses the existing content heading or named Structure group. All previously
verified query, mutation, permission, navigation and notification behavior remains in scope.

See [final-polish verification](../evidence/structure-explorer-final-polish-verification.md).


### Full-width Rooms workspace — 2026-10-30

The Rooms tab now uses a full-width results area with Building/Floor dropdowns; the earlier optional location sidebar/Sheet is no longer rendered. Structure Explorer remains a separate tab. Primary filters use a responsive four/two/one-column grid. Advanced filters default to collapsed and contain Independent Only, which remains mutually exclusive with Building/Floor. Applied chips and Clear All share one wrapping row and disappear without criteria. Show the result count once above the table; pagination keeps page metadata and controls. Preserve local filter focus while retaining history and explicit Room Detail/Quick View restoration. See [verification](../evidence/rooms-fullwidth-workspace-verification.md).


### Quiet successful creation — 2026-10-31

Normal Property/Building/Floor/Room creation uses the existing notification and scoped list refresh. Do not add transient newly-created Detail links or success banners to Structure or list sections; retain per-item navigation. Preserve open Building/Floor selection and URL state. Consecutive-create instructions and committed-write recovery controls remain functional. This supersedes earlier contextual saved-item-link guidance. See [verification](../evidence/quiet-creation-feedback-verification.md).


### Always-visible Room filter toolbar — 2026-10-31

The Rooms toolbar now shows code, status, Building, Floor and exact Room type directly in a five-field desktop row, wrapping responsively on smaller screens. There is no Advanced Filters disclosure or available-only checkbox. Independent Only stays directly accessible. Preserve available-only deep-link values and their removable chip; do not silently rewrite existing URLs. This supersedes the earlier collapsed-advanced-filter layout. See [verification](../evidence/always-visible-room-filters-verification.md).


### Room result eye action — 2026-10-31

Room results use one eye icon to invoke the existing Quick View callback, with the shared icon hover treatment and tooltip. Do not add a duplicate text Quick View button or a second Detail action to the action cell. Room-code links remain the explicit Room Detail navigation. Responsive cards use the same preview icon. See [verification](../evidence/room-eye-action-verification.md).

## Dialog sizes

`FormDialog` takes a `size` chosen by what the dialog holds, never by the screen. Narrow
screens use the full width less a 1rem margin; the height stops at `100dvh - 4rem` and only
the body scrolls, with the header and the footer fixed.

| Size | Width | Holds |
|---|---|---|
| `sm` | 28rem | A sentence to confirm, lifecycle forms, access confirmations |
| `md` (default) | 40rem | A form of one to three fields |
| `lg` | 52rem | A form with its consequences beside it, hierarchy forms |
| `xl` | 64rem | Picking from a table: Room, Tenant, participants, Room create |

Features never set `max-w-*` on a dialog. From `lg`, `FormDialogColumns` puts the inputs on
the left and a `DialogAside` (an `ImpactNote`, an estimate, a running total) on the right, and
stacks them below `lg`.

## Dialog recipes

A dialog is composed from the shared parts by one of these recipes; the Storybook stories under
`UI/Dialog recipes` are the starting point for a new one. Two columns are chosen by what reacts to
the input, not by how many fields there are.

| Recipe | Size | Structure | Use when |
|---|---|---|---|
| Confirm | `sm` | One sentence, optional reason (`ReasonDialog`) | Issue, publish, a reason step |
| Form | `md` | One column in `FormDialogBody` | 1–4 fields and nothing that reacts to them |
| Input + aside | `lg` | `FormDialogColumns`: inputs, then `DialogAside` | The input causes something to see: consequences, an estimate, a total |
| Picker | `xl` | A searchable table | Choosing records |
| Input + table | `lg` | One or two inputs in a row above the table; `FormDialogColumns` and `xl` only when the form needs a column of its own | Bulk work over many rows |

The dismiss button reads **Đóng** (`DialogButtons`, `ConfirmationDialog`); `dismissLabel` changes it
when another word is clearer, such as **Quay lại**. A dialog states the preconditions that would
make its result partial before the user submits, such as a billing period that is not finalized.

Work leaves a dialog for a page or a full-height panel when it needs more than one screen even in
two columns, has steps the user may leave and resume, or opens a second dialog with its own form.

A shared dialog part is promoted from a feature once a second feature needs it.

### Messages in forms and dialogs

The same rules hold for page forms and page-level notices. Each kind of message has one part and
one place. No field reserves a blank line for an error; the
error appears under the field when there is one (owner decision 2026-12-08).

| Message | Part | Where |
|---|---|---|
| One field is wrong | `FieldError` (`FormMessage` and `FieldFrame` render it) | Under that field |
| Several fields together are wrong, such as allocations above the amount | The running total turns into the error, and the fields it adds up are marked invalid | On the total line |
| A precondition or a consequence | `ImpactNote` (`warnings` for what to check, `notices` for what follows), or `Alert size="compact"` when the dialog has no aside or on a page form | Beside the inputs or above the table; one box per dialog |
| The write failed, or a page cannot show its data until the user acts | `WriteProblem` or a default `Alert`, with the recovery button inside it | At the end of the body, or above the content it blocks |

A precondition notice says what is missing and what it affects in one or two lines. Money inputs
group digits with dots, as amounts are shown everywhere else.

Two checks run with the unit tests: `expectDistinctActions` (from `src/testing`) fails when two
footer buttons start with the same word, and `dialog-layout.test.ts` fails on `max-w-*`, `max-h-*`
or numeric spacing of 12px or more in a feature dialog, and on a hand-made `role="alert"` in any feature file. A line that needs one anyway carries
`// dialog-layout: <reason>`.
