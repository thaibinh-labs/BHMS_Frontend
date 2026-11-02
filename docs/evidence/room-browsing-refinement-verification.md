> Superseded placement: the later [operational workspace update](room-workspace-verification.md)
> replaces embedded Building/Floor Room lists with configuration-to-workspace links. The
> checks below remain evidence for the earlier implementation, not current acceptance.

# Room browsing refinement — verification record

Date: 2026-10-29. Scope: Property tabs, embedded Building/Floor Room lists,
shared controls, contextual creation, and safe list returns.

## Delivered behavior

- Property opens on **Tất cả phòng**; **Theo cấu trúc** exposes the Building list.
  `tab=rooms|structure` and independent list filters survive child navigation.
- Building shows its Floor list followed by all Rooms in that Building. Floor shows
  its own Rooms. Fixed route scope is applied before optional Room criteria; conflicting
  criteria block Room requests instead of widening the result.
- `RoomListSection`, filter/results components, location queries, and form-state hooks
  replace the combined page implementation. Embedded content has no nested page shell.
- Room filters own only `roomQ`, `roomStatus`, `roomPage`, `roomPageSize`,
  `roomTypeLabel`, `roomAvailableOnly`, `roomBuildingId`, and `roomFloorId`.
  Hierarchy lists retain `q/status/page/pageSize`. Reset affects only Room filters.
- Shared Tabs, SearchableSelect, Select, Checkbox, Button, StatusBadge, DataTable,
  detail links, and DataTablePagination supply operational controls. Secondary filters
  use a collapsed disclosure with an active-criteria count; location options load on demand.
- Contextual create prefills an editable Building/Floor. Committed creation opens Room
  detail and its Back action restores the exact originating hierarchy list.
- Legacy Room directory URLs translate to the Property Room tab; malformed criteria
  and contradictory Property scope are rejected. Detail/create URLs remain supported.
- The mock server now simulates Room reads/writes, scoped permissions, versions,
  optional locations and hierarchy lifecycle blockers. It does not certify server
  authorization, transaction, audit, or database behavior.

## Verification boundaries

The maintained Room browser suite is `apps/e2e/room-browsing.spec.ts`. It covers
375/768/1024/1440 px, Property-only/Building-only/Floor Rooms, separate filter
namespaces, tab return, full-range rent, contextual creation, keyboard opening of a
location selector, idle Escape dismissal and focus restoration. It checks page-level
overflow and captures Property/create-dialog screenshots. Long codes, labels, capacity,
area and Int64 rental amounts are synthetic fixtures.

Focused unit/component suites cover Room scopes, legacy links, safe returns,
read-only and denied readers, exact rent, creation, lifecycle and stale-edit blocking.
Hierarchy regression tests explicitly select the Structure tab where Building lists
are their subject. Shared component behavior is verified through the existing controls.

## Executed checks

All commands ran from `apps` on 2026-10-29.

| Check | Result |
| --- | --- |
| Focused Properties, hierarchy, Room, cache and navigation Vitest selection | 190/190 passed |
| Final Room workflows, hierarchy acceptance, scoped filters and shared picker selection | 46/46 passed after dependency repair |
| Playwright: `room-browsing`, `hierarchy-workflows`, `form-validation-layout`, `properties-ui-consistency` | 15/15 Chromium scenarios passed |
| `yarn check-types` | App and tooling passed |
| `yarn check-boundaries` | 41/41 passed |
| `yarn lint` | Passed; 81 browser-test warnings, zero errors |
| Final `yarn build` | Passed; outdated Browserslist data advisory remains |
| `git diff --check` | Passed |

Property and create-dialog screenshots were inspected, including mobile wrapping and
long Room codes/type labels and full-range rent. Screenshots are generated under the
Playwright `test-results` directory; no production records or credentials are used.

Nested-picker tests exposed stale installed Radix dependencies under the Dialog package
that differed from the lockfile. The stale local dependency directory was preserved
under `node_modules.stale-room-review`, and installation was rebuilt from the frozen
lockfile. Popover is pinned to 1.1.23, matching Dialog's declared version. The shared
picker handles Escape explicitly and ignores selection callbacks while disabled; its
new nested-dialog regression confirms that the first Escape closes only the picker
and restores focus. No dialog-level workaround was introduced.

## Remaining release boundary

Authenticated backend acceptance has not been established by these mock/browser checks.
The broader Room R6/R7 checklist, including complete error/race coverage, Storybook
acceptance, approved live dataset, credentials, certificate trust, and live server
mutation/audit evidence, remains independently tracked in the
[Room integration plan](../implementation/plans/room-api-integration-plan.md).
