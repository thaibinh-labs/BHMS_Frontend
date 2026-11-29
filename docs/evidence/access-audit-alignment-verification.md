# Access and audit alignment verification

Date: 2026-11-29. Scope: frontend branch `refactor/access-audit-simplification` against the
backend branch of the same name, after the backend access contract cleanup. Plan:
[access and audit alignment](../archive/plans/access-audit-alignment-plan.md).

## Changes

- Property, Building, Floor, Room, Tenant and user account status changes call one
  `PUT .../status` route with `isActive`.
- Access administration lives in Users: the user page edits the Owner flag and
  (Property, role) rows with the fixed Manager and CashierAccountant roles, whose
  capabilities are shown read-only from `GET /roles`. The access write returns the
  account document. The user list filters a Property's members with `property`.
- `/app/access`, the role editor, the permission matrix, the member editor, the grant
  pickers, `access.roles.manage` and the delegate fixture actor are removed.
- Audit labels the `<resource>.status.set` actions, reads actor roles as names and
  assignments as `propertyId:role:`, and drops Role resources and links.
- MSW fixtures use the backend role catalogue (`CapabilityCatalog.DefaultRoleMappings`).
- `docs/integration/contracts/openapi-2026-11-29.json` is the backend document exported
  from `GET /openapi/v1.json` of the backend branch, without the test-host routes.

## Verification

Commands ran from `apps` against synthetic MSW fixtures, once after the last change.

| Check | Result |
| --- | --- |
| `yarn check-types`, `yarn lint`, `yarn check-boundaries` (49 probes) | Pass |
| `yarn test:ci` | First run: 31 failures in 10 files from fixtures and expectations of the removed contract; fixed, then the failing files re-run green. One failure remains, see below |
| `yarn build`, `yarn check-production` (68 files) | Pass |
| Mock Playwright suite | First run: 161 passed, 9 failed. 5 fixed (audit values, fixed-role fixtures, a forbidden-state spec no fixed role can reach any more); the 4 remaining are listed below |
| Live Playwright specs | Not run: they need a provisioned dataset and the `BHMS_E2E_*` values. `e2e/live/access.live.spec.ts` is rewritten for the Owner on the user page |

## Failures that predate this change

Each also fails on `785b5fe`, the commit before this branch:

- `src/app/__tests__/audit-contextual-links.test.tsx` "Property history uses its intended
  target and returns to the source" times out after 5 s.
- `e2e/compact-property-modals.spec.ts` (two specs) and `e2e/confirmation-layout.spec.ts`
  (two widths): dialog widths differ from the expected 768 px and 512 px by 64 px. On
  `785b5fe` the same specs fail at every width.

## Limits

- Mock tests do not prove backend integration; the live run is outstanding.
- `GET /roles` and `GET /users?propertyId=` are Owner-only in the backend; the frontend
  shows them only on Owner pages.
- The Tenant forbidden-state browser spec was removed: both fixed staff roles hold
  `tenant.read`. The unit suite still covers the state with a narrowed fixture.
