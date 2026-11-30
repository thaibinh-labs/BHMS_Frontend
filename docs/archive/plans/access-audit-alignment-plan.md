# Access and audit alignment: implementation plan

| Metadata | Value |
| --- | --- |
| Type | plan |
| Status | delivered 2026-11-29; approved by the owner on 2026-11-29 |
| Owner | Binh Vo |
| Authority | [DEC-087](../../../../BHMS_Specifications/00-foundation/decision-log.md#dec-087--ba-vai-trò-cố-định-chỉ-owner-quản-trị-quyền); backend [access simplification plan](../../../../BHMS_Backend/docs/implementation/plans/access-simplification-plan.md) group 10; backend [status change plan](../../../../BHMS_Backend/docs/implementation/plans/status-change-plan.md); backend [access contract cleanup plan](../../../../BHMS_Backend/docs/implementation/plans/access-contract-cleanup-plan.md); owner decisions of 2026-11-29 (this page, "Decisions") |
| Last reviewed | 2026-11-29 (comparison of the frontend adapters with the backend branch) |

The backend branch `refactor/access-audit-simplification` replaces configurable access with three
fixed roles, gives each resource one status route, and records one audit action per command. The
frontend still calls the removed routes and parses the old shapes, so most screens that change
access, status or audit fail against that branch. This plan brings the frontend onto that contract
and removes the frontend code that only served the removed features.

## Outcome

- Every adapter and Zod schema matches the backend contract after the access contract cleanup.
- Access administration is part of Users: the user detail page edits the Owner flag and the
  (Property, role) assignments. The `/app/access` page, the role editor, the permission matrix, the
  member editor and the grant pickers are removed.
- Status changes of Property, Building, Floor, Room, Tenant and user accounts call one
  `PUT .../status` adapter with `isActive`.
- Audit screens know the current actions and shapes only.
- Estimated about 3,000–4,000 fewer lines, most of them in `features/access`.

## Contract changes

Backend `refactor/access-audit-simplification` against frontend `main`, including the access
contract cleanup.

| Area | Frontend today | Backend contract |
| --- | --- | --- |
| Hierarchy and Room status | `POST .../deactivate`, `POST .../reactivate`, body `{ reason, version }` | `PUT .../status`, body `{ isActive, reason, version }`. A resource already in the requested state returns 200 unchanged |
| Tenant status | `POST .../tenants/{id}/deactivate` and `.../reactivate` | `PUT .../tenants/{id}/status`, body `{ isActive, reason, version }` |
| User account status | `POST /users/{id}/deactivate` and `.../reactivate`, body `{ accessVersion, reason }` | `PUT /users/{id}/status`, body `{ isActive, accessVersion, reason }` |
| Assignment | `{ propertyId, roleId, extraCapabilities }` | `{ propertyId, role }`, role `Manager` or `CashierAccountant` |
| User access | `GET` and `PUT /users/{id}/access` return `{ userId, accessVersion, isGlobalOwner, assignments }` | `GET` removed; `PUT` returns the account document of `GET /users/{id}` |
| Property access | `{ roleId, roleName, roleCapabilities, extraCapabilities, effectiveCapabilities, … }` | `{ propertyId, role, effectiveCapabilities, accessVersion, hasGlobalAccess }` |
| Roles | `GET /roles`, `GET`/`POST /properties/{id}/roles`, `PUT /roles/{id}`, `PUT /properties/{id}/roles/{id}` | Only `GET /roles`, returning `[{ name, capabilities }]` for Manager and CashierAccountant |
| Members | `GET /properties/{id}/users`, `GET`/`PUT /properties/{id}/users/{userId}/access` | Removed; `GET /users?propertyId=` lists members |
| Capability catalog | `GET /access/capabilities` | Removed |
| Capabilities | `access.roles.manage` exists | Removed; `access.users.manage` is Owner-only |
| Audit actions | `<resource>.deactivate`/`.reactivate`, `access.property.replace`, `access.role.create`, `access.role.capabilities.set`, `access.development.reset` | `<resource>.status.set` with a `Status` change (`identity.user.status.set` keeps `IsActive`); the role and Property-access actions are gone |
| Audit detail | Actor roles `[{ id, name }]`; `Role` resource and references; `Assignments` value `propertyId:roleId:extraCapabilities` | Actor roles `string[]`; no `Role` resource or reference; `Assignments` value `propertyId:role:` |
| Audit cursor | Bound to the reader's access version | Version 2, not bound to access; the client sends it back unchanged, so no client change |

## Decisions

| # | Decision | Consequence |
| --- | --- | --- |
| F1 | Access administration moves into Users; `/app/access` is removed (owner, 2026-11-29) | The user detail page is the only place to edit an account and its access. `features/access` keeps only the current actor's Property access read and capability labels |
| F2 | The backend access contract cleanup lands before this plan (owner, 2026-11-29) | The frontend adapts to the final contract once |
| F3 | The frontend branch is renamed to `refactor/access-audit-simplification`, matching the backend (owner, 2026-11-29) | The two pull requests pair by name; D8 of the access plan is updated |
| F4 | No compatibility for removed routes, actions or old audit values. The development database is recreated (owner preference, 2026-11-29) | Labels and parsers for removed actions go; no redirect from `/app/access` |
| F5 | Status dialogs keep separate "deactivate" and "activate" wording; only the adapter is shared | The UI does not change for users; one adapter per resource |

## Compatibility

- **Order:** the backend cleanup plan is delivered first. Each frontend commit then works against the
  backend branch tip, and both pull requests merge together.
- **Mocks follow the contract:** MSW handlers and fixtures change in the same commit as the adapter
  they serve, so mock tests never pass on a shape the backend does not return.
- **Proof against the real backend:** item 4.2 runs the live Playwright specs against the backend
  branch and records the result in `docs/evidence`. Mock tests alone do not prove integration.
- **Contract snapshot:** item 4.1 replaces the stored OpenAPI snapshot in
  `docs/integration/contracts` with one generated from the backend branch.

## Checkpoints

Each item is one commit and passes `check-types` and `lint`, plus `check-boundaries` when
cross-feature imports change. Tests run once, after the last item (owner, 2026-11-29).

### 1. Branch

- [x] 1.1 Rename `refactor/access-simplification` to `refactor/access-audit-simplification`;
  commit this plan.

### 2. Status routes

Independent of the access cleanup. Delivered as one commit, since the three items share
`api-routes.ts` and the status mocks.

- [x] 2.1 Property, Building, Floor and Room: `apiRoutes` gets one `status` route per resource; the
  adapters (`properties.ts`, `building-queries.ts`, `floor-queries.ts`, `room-queries.ts`) take
  `isActive`. Callers (`use-property-dialog`, building and floor forms, `room-write`) pass
  `isActive` instead of choosing a route. MSW handlers and tests follow.
- [x] 2.2 Tenant: `tenantsApi.setStatus`; `tenant-status-dialog` and `use-tenant-status-command`
  pass `isActive`.
- [x] 2.3 Users: `usersApi.setStatus`; `account-action` passes `isActive`.

### 3. Access and audit

- [x] 3.1 Capabilities and session: remove `access.roles.manage` from `lib/capabilities.ts`, the
  fixture actors, the route catalogue and every check. The Property access schema takes `role` and
  drops `roleId`, `roleName`, `roleCapabilities` and `extraCapabilities`.
- [x] 3.2 User creation: assignments are `{ propertyId, role }`; the extra-capability step
  (`user-create-permissions`) and its validation go; the role picker reads `GET /roles` and shows
  each role's capabilities read-only.
- [x] 3.3 User access in Users: move the access panel and the assignment editor from
  `features/access` into `features/users` and simplify them to the Owner flag and
  (Property, role) rows. Reads use the account query; the access write updates that same cache
  entry. The Users list gets the `propertyId` filter, replacing the member list of the access page.
- [x] 3.4 Remove the access page: the `/app/access` route and catalogue entry, the role editor,
  permission matrix, member editor, grant pickers, the access list and their hooks, policies,
  translations and Storybook stories. `features/access` keeps `authority-reads.ts` and
  `permission-presentation.ts`; the `users:access` boundary surfaces go. Audit links to
  `/app/access/...` point to `/app/users/{id}`.
- [x] 3.5 Audit: labels and field maps use `<resource>.status.set`; remove the role,
  Property-access and development-reset actions, the `Role` resource type and role links; parse
  actor roles as strings and `Assignments` as `propertyId:role:`.
- [x] 3.6 Visibility review: check each capability-gated control against the fixed role matrix in
  the backend `RoleMatrixTests`; update the Playwright flows for Manager and Cashier; delete the
  role editor and grant specs.

### 4. Close-out

- [x] 4.1 Update `docs/architecture` (`api-layer.md`, `application-overview.md`,
  `module-boundaries.md`), `docs/integration/current-api-integration.md`,
  `docs/integration/frontend-traceability.md` and the OpenAPI snapshot. Mark item 10 of the backend
  access plan delivered with a link to this plan.
- [ ] 4.2 `yarn test:ci`, `build`, `check-production`, the mock Playwright suite and the live
  Playwright specs against the backend branch; record the results in `docs/evidence`.
- [x] 4.3 Move this plan to `docs/archive/plans` with a Result section.

## Tests to change

| Tests | Change |
| --- | --- |
| `src/app/__tests__/access-integration`, `access-policy`, `administration-integration`, `users-workflows`, `router` | Access in Users; no access route; fixed roles |
| `src/app/__tests__/audit-workflows`, `audit-contextual-links`; `features/audit` unit tests | Current actions, string roles, no Role references |
| `src/app/__tests__/room-workflows`, `contract-workflows`; properties and tenants hook tests | Status adapter |
| `features/users` unit tests (`user-create-model`, `users`, `users-keys`) | New assignment shape |
| `features/access` tests of removed code | Deleted with the code |
| `e2e/role-editor-layout`, `access-d3`, `access-patterns`, `access-integration` | Deleted or folded into `users-workspace` |
| `e2e/administration-foundation`, `audit-history`, `users-workspace`, `properties-ui-consistency`, `remaining-surfaces`; live `room-location`, `tenant` | New routes and screens |

## Risks

| Risk | Mitigation |
| --- | --- |
| A screen keeps calling a removed route that no test covers | Item 3.4 searches for every removed route and capability; item 4.2 runs the live specs |
| Mocks drift from the backend | Mocks change with their adapter; the live run in 4.2 is the check |
| Moving the access panel breaks the user detail page's unsaved-change and revision handling | Move first, then simplify, within item 3.3, keeping `users-workflows` green |

## Backend findings

Points found while comparing the two sides. Contract changes are in the backend
[access contract cleanup plan](../../../../BHMS_Backend/docs/implementation/plans/access-contract-cleanup-plan.md)
(C1–C6, before this plan); the leftover custom-role columns on `ApplicationRole` are its item L1, for
later.

- B1, found 2026-11-29: `POST /api/v1/users/refresh` declares no 200 response in OpenAPI, because
  `SignInHttpResult` carries no response metadata. The contract test checks its 401 response until
  the backend declares the 200 token response (as `login` does). Proposed for later; not changed
  here.

## Status and evidence

- 2026-11-29: plan written.

## Result

Delivered 2026-11-29 on `refactor/access-audit-simplification` in six commits: the plan, status
routes, access administration in Users, audit alignment, browser flows, and the contract snapshot.

- Differences from the plan: items 2.1–2.3 are one commit. The delegate fixture actor is removed,
  since no fixed role administers access at a Property. The Users list filter uses the `property`
  query parameter; `propertyId` stays the Property scope selector. The Property page links its
  access action to the filtered Users list.
- Checks and results are in the [verification record](../../evidence/access-audit-alignment-verification.md).
  Item 4.2 is open: the live Playwright run needs a provisioned dataset.
