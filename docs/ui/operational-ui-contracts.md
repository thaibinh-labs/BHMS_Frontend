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
item actions name their target. Long-form submit uses a single sticky footer,
superseding the existing role top-submit placement. Keep native submit semantics,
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
| Evidence                | `apps/e2e/administration-foundation.spec.ts`, `apps/e2e/users-workflows.spec.ts`, and `apps/src/app/__tests__/users-workflows.test.tsx`; see [D2 verification](../evidence/administration-users-verification.md).                                |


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
