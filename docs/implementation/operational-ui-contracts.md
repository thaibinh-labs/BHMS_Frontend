# Operational UI Contracts

**Status:** Gate U4 baseline, 2026-09-26.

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

| Field | Required decision |
| --- | --- |
| Screen and API contract | Name the screen and released list/query contract. |
| Small-screen strategy | Choose horizontal scroll, selected essential columns, or a feature-specific alternate representation. |
| Essential information | Identify the cells and row action that remain usable at the smallest supported viewport. |
| Accessibility | State table caption/label, action label, keyboard path, and focus behaviour. |
| Evidence | Link focused tests, story state, and any browser verification. |

No business list screen is released at Gate U4, so no screen-specific responsive
decision is asserted yet. The first such record belongs to MG-01, not to the
feature-neutral table primitive.

## Users account list — D2 responsive record (2026-10-09)

| Field | Decision |
| --- | --- |
| Screen and API contract | `/app/users?scope=all`; A01 GET `/api/v1/users`, server-side `search`, `page`, `pageSize=20`. U02 is called only after opening account detail. |
| Small-screen strategy | Shared keyboard-scrollable table wrapper; retain the complete essential projection, without page-level horizontal overflow. No unsupported status/role filters or current-page-only search. |
| Essential information | Display name, Owner indicator when applicable, account activity, and labelled account-detail link. Login and assignments are detail-only fields. |
| Accessibility | Table label `Danh sách tài khoản`; action `Xem tài khoản {displayName}`; shared keyboard scrolling, visible focus, and 44px actions. Search has a visible label. Back from detail validates and restores global search/page context. |
| Evidence | `apps/e2e/administration-foundation.spec.ts`, `apps/e2e/users-workflows.spec.ts`, and `apps/src/app/__tests__/users-workflows.test.tsx`; see [D2 verification](administration-users-verification.md). |
