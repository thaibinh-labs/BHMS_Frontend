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
