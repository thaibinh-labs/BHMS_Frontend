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

## Operational filters

`OperationalFilters` owns only `q`, `propertyId`, `status`, `from`, and `to`.
It clears `page` whenever one of those values changes, and its reset action
removes only those owned keys plus `page`. Any unrelated query parameter stays
owned by the enclosing route or feature.

The component does not fetch data, interpret business statuses, or establish a
global search. A feature decides which supported controls to render and maps the
resulting URL query to its released API contract.

## DataTable responsive decision record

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
| Accessibility | Table labels `Danh sách khu trọ` / `Danh sách tòa nhà`; visibly labelled native search/status controls; shared pagination and keyboard scrolling. Dialogs use labelled fields, inline errors and first-invalid focus; shared draft-discard guard protects exits. |
| State/ownership | Directory ignores Header selection and retains remembered Property. Nested routes validate path/query scope. Filter edits reset page, reset removes only owned filter keys. Invalid, empty, no-match, out-of-range, loading and retry states are distinct. Creation is global; selected facts/Building queries use actor and P keys. |
| Evidence | [Property verification](../evidence/property-management-verification.md); browser journeys at 375/768/1440px with synthetic MSW state. Real-backend acceptance remains pending. |


## Building and Floor hierarchy — 2026-10-11

| Field | Decision |
| --- | --- |
| Screen/API | Property detail lists Buildings (M05); Building detail lists Floors (M11). Both use server `search`, `status`, `page`, `pageSize` through owned URL keys, with default 20 and range 1–100. Entity detail uses M06/M12. |
| Small-screen strategy | Shared keyboard-scrollable table container retains full essential columns. Building: code/name link and textual status. Floor: code/name link, textual status and nullable order. Internal table scrolling is allowed; page-level overflow is rejected. |
| Ordering | Preserve backend normalized-code then ID ordering; display order is a nullable fact, not an invented client sort. |
| Context/return | Parent pages own child list filters. Native labelled detail links carry a validated return location for their immediate parent; return restores search/status/page. No broad fan-out reads or synthetic child counts. |
| Commands | Parent section owns eligible Create action. Details expose bounded edit/lifecycle dialogs. Fixed ancestor summaries link to authorized parents; immutable codes are read-only. Editing/create requires active ancestors, while lifecycle distinguishes deactivation from reactivation. |
| Validation/recovery | Blank order sends null; invalid, fractional, negative and out-of-int32 values focus inline errors without writes/toasts. Equivalent numeric text is unchanged. Accepted versions remain isolated from background facts; reload/discard is explicit. Failed target/parent reads suppress writable entry actions, while mounted drafts retain recovery. |
| Accessibility | Labelled table/search/status/pagination, 44px links/actions, keyboard entry, dialog focus containment/return and shared draft-discard guard. Parent links and Header scope changes use that guard. |
| Verification | [Hierarchy acceptance](../evidence/hierarchy-frontend-acceptance.md): 375/768/1440px journeys, read-only navigation, conflict preservation, keyboard discard/focus and 200% equivalent reflow at 720 CSS px / DPR 2. Native browser zoom controls and screen-reader certification are outside this automated evidence. |
