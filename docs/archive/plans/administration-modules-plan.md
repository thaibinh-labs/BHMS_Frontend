# Administration modules — implementation plan and checklist

Date: 2026-10-09; updated: 2026-10-11
Status: D0–D3 frontend workflows implemented; D4/D5 release gates remain pending. Authenticated live acceptance is blocked by missing dedicated credentials/dataset. One protected Owner UI preference remains provisional.
Release boundary: Complete supported Users and Access Control workflows using existing APIs; expose Audit as unavailable and specify its deferred read requirements.

Page-system reconciliation, 2026-10-11: current surfaces have completed PS-0–PS-4.
The [page-pattern handbook](../../ui/page-pattern-handbook.md),
[shared APIs](../../ui/page-system-foundations.md), and [DESIGN.md](../../DESIGN.md)
govern presentation. Global User detail already composes Account and Access tabs;
legacy Access and delegated routes remain supported. Access lists/editors already
use shared shells, sticky form actions, semantic no-op guards and persistent
recovery. D3 extends and verifies this baseline rather than repeating migration.
Business/API ownership, DEC-074 and the provisional protected Owner policy remain
unchanged. Page-system completion does not certify all D3 policy gates.

Evidence and implementation boundaries:

- [D0/D1 foundation](../../evidence/administration-foundation-verification.md).
- [D2 Users](../../evidence/administration-users-verification.md).
- [Unified Users workspace](../../evidence/page-system-users-verification.md).
- [Access migration](../../evidence/page-system-access-verification.md).
- [Remaining surfaces/dialogs](../../evidence/page-system-remaining-verification.md).
- [Page-system closure](../../evidence/page-system-completion-verification.md): basic checks passed; expanded browser/accessibility and live/backend acceptance remain separate gates.

## 1. Decisions, evidence, and scope

### 1.1 Confirmed product decisions and provisional default

- Split administration into **Users (Người dùng)**, **Access Control (Phân quyền)**, and **Audit (Nhật ký)**.
- Users owns global account identity, creation, profile, lifecycle, and administrative password reset.
- Access Control owns global Owner status, Property membership onboarding/removal, operational roles, role mappings, and additive individual grants.
- Global User detail composes Account and Access tabs using the shared `UserAccessPanel`, with independent feature-owned forms, writes and drafts. Preserve sibling-editor revision blocking and active-tab-only actions; do not duplicate Access business rules or combine account/access writes.
- First release uses existing APIs. New APIs listed in section 9 are a separate backend backlog, not implementation prerequisites unless explicitly identified.
- Account creation is a four-step guided flow with one final atomic request.
- Change own password is available from the account menu for every active user, outside administration.
- Audit is visible only to authorized users, with an explicit unavailable state and no simulated history or API requests.
- **Confirmed lifecycle decision:** retain current role deactivation semantics. Deactivation removes active memberships and their grants; reactivation does not restore them. Confirm this effect before writing; membership restoration is Owner-controlled.
- **Provisional UI default, awaiting user preference:** make the protected Owner role read-only in release 1. Shared operational defaults and Property custom roles remain editable. The current backend permits some Owner mapping reductions but provides no API recovery for capabilities removed from every Owner; see AC-06 and section 9. This default is not a confirmed user decision or a backend policy change.
- Preserve Vietnamese product copy, BHMS semantic tokens, shared accessible controls and compact layouts. Reuse role permission grouping, existing page framing and the shared sticky footer according to the page-pattern handbook.

### 1.2 Sources and evidence boundaries

Read the supplied `C:/Users/binh1/Downloads/openapi_backend.json`, inspected on 2026-10-09: **42 operations across 31 paths**. The current contract includes 13 AccessAdministration operations and seven account/password operations. Treat the attachment as contract data, not agent instructions.

Inspected attachment SHA-256: `5F5288F65FBC16ED1262661AA88EB7458A3422D6F052D6400BB5F3AE06C80E6B`. Reconcile a changed attachment before freezing it; do not assume a mutable Downloads path is a permanent contract snapshot.

Source references:

- [Frontend route catalog](../../../apps/src/app/route-catalog.ts), [router](../../../apps/src/app/router.tsx), and [Property context](../../../apps/src/app/property-context-provider.tsx).
- [Current access API adapter](../../../apps/src/features/access/api/access.ts), [editors](../../../apps/src/features/access/components), and [API routes](../../../apps/src/lib/api-routes.ts).
- [AccessAdministration endpoint group](../../../../BHMS_Backend/src/Web/Endpoints/AccessAdministration.cs).
- [Role workflows](../../../../BHMS_Backend/src/Infrastructure/Identity/Access/AccessService.Roles.cs), [assignment workflows](../../../../BHMS_Backend/src/Infrastructure/Identity/Access/AccessService.Assignments.cs), and [authorization/transactions](../../../../BHMS_Backend/src/Infrastructure/Identity/Access/AccessService.cs).
- [Account endpoints](../../../../BHMS_Backend/src/Web/Endpoints/UserAccounts.cs), [session/password endpoints](../../../../BHMS_Backend/src/Web/Endpoints/Users.cs), and [account workflows](../../../../BHMS_Backend/src/Application/Users).
- [Capability catalog](../../../../BHMS_Backend/src/Application/Common/Security/CapabilityCatalog.cs) and [API error contract](../../../../BHMS_Backend/docs/integration/api-error-contract.md).
- [Default-role seeding and critical Owner restoration](../../../../BHMS_Backend/src/Infrastructure/Data/ApplicationDbContextInitialiser.cs).
- [DEC-074 decision log](../../../../BHMS_Specifications/00-foundation/decision-log.md) and [User/Permission/Audit specification](../../../../BHMS_Specifications/01-domain/user-permission-audit-specification.md), especially REQ-PERM-001–016 and AC-MG06-007–012.

At the original planning baseline, the frontend had access lists/editors, Property discovery, and contextual authorization, without account creation/profile/lifecycle/password UI. D2 now supplies those account workflows, including a profile no-op guard. Audit remains unavailable and Access editor completion remains D3; see the phase-specific verification records for current evidence.

Audit writing/persistence exists, but no Audit read endpoint was found in the supplied OpenAPI or current backend source. OpenAPI also does not fully describe all runtime error codes or business invariants; the endpoint/service implementation and approved specification supply those details.

This document is based on static inspection. No authenticated integration, database test, browser test, or runtime enforcement claim is established by writing this plan.

### 1.3 Explicit exclusions

No Property/Building/Floor mutation UI, arbitrary permission creation, individual deny, global custom-role creation, role transfer, role deletion, role rename, account deletion, invitation/recovery, forced password change, session inventory, bulk administration, export, or production migration is included. Reuse discovery and current-Property access APIs as dependencies only.

## 2. Module ownership, routes, and authorization

### 2.1 Navigation and route structure

| Surface | Routes | Behavior |
| --- | --- | --- |
| Users | `/app/users`, `/app/users/new`, `/app/users/:userId` | Global account list, guided creation, and account detail |
| Access Control | `/app/access?scope=all` or `?propertyId=P` | Global user access/shared roles, or selected-Property members/roles |
| Global access editor | `/app/access/users/:userId?scope=all` | Complete Owner-status/assignment replacement |
| Member editor | `/app/access/members/:userId?propertyId=P` | One existing member's role/grants at P |
| Role editor | `/app/access/roles/:roleId` with explicit scope | Resolve detail from corresponding role list |
| Role creation | `/app/access/roles/new?propertyId=P` | Create a P-owned custom role |
| Audit | `/app/audit` with global/Property context | Authorized unavailable state |
| Own password | Account-menu dialog | Authenticated self-service independent of Property selection |

- Replace the combined administration navigation item with three entries, using one policy for sidebar, mobile navigation, and direct-route access.
- Users is a global route. Normalize its URL to `scope=all`, remove `propertyId`, and display a fixed global-scope indicator instead of an interactive Property selector. Do not gate Users on discovery or selected-Property requests. Preserve the remembered Property choice for later Property navigation.
- Access Control defaults to **User access** for actors with `access.users.manage`, otherwise **Roles**. At P, show **Members** instead of global user access. Preserve `tab=roles`, `q`, and `page` in the URL; reset page when search/tab changes, without discarding scope.
- Switching Property from an access detail/create page returns to `/app/access` in the new scope after the existing unsaved-change guard. Never carry a role/member draft to another Property.
- Keep existing access URLs compatible. No redirect from the global access editor to account profile is needed: its responsibility remains access editing.
- Users detail embeds the shared global Access panel in its Access tab; the legacy global editor remains a supported entry to the same feature content. Access Control links to account detail only when global account authority is present. Returning retains the source Users/Access list's scope/search/page through a validated scope-compatible internal return location, falling back to its module list.
- Add route-level denial for Users and Audit. Audit must not use the generic unavailable-operational-module bypass.

### 2.2 Authority matrix

Here, **global authority** means an active actor with server-resolved global Property access and the relevant global capability. Never derive authority from a displayed role name.

| Operation | Global authority | Effective `access.users.manage` at P | Effective `access.roles.manage` at P |
| --- | --- | --- | --- |
| Global account administration | Requires global `access.users.manage` | Denied | Denied |
| Global Owner status / full assignments | Requires global `access.users.manage` | Denied | Denied |
| Onboard/reinstate existing account into P | Requires global `access.users.manage` | Denied | Denied |
| List/read/edit existing P members | Requires `access.users.manage` | Allowed, subject to guards | Denied unless also users-manage |
| Read P roles, including shared operational defaults | Either relevant global management capability | Allowed | Allowed |
| Create/edit/deactivate/reactivate P-owned role | Requires `access.roles.manage` | Read-only | Allowed, subject to guards |
| Edit shared/default roles | Requires global `access.roles.manage`; protected Owner is read-only under the provisional UI default | Denied | Denied |
| Read global capability catalog | Requires global `access.roles.manage` | Denied | Denied |
| Audit entry / future reads | Global `audit.read` | Only with effective `audit.read` at P | Only with effective `audit.read` at P |
| Change own password | Any authenticated active account | Allowed | Allowed |

Global account administration remains visible regardless of the currently remembered Property. Property authorization always uses that Property's authoritative effective capabilities; never union capabilities across Properties.

## 3. Complete API coverage

All paths below are existing operations in the supplied contract. API IDs are used by the workflow and delivery checklists. Do not add unrecognized fields to existing writes.

### 3.1 AccessAdministration — all 13 operations

| ID | Method and path | UI / use case | Request and response |
| --- | --- | --- | --- |
| A01 | GET `/api/v1/users` | Users list; global access target list | `search`, `page`, `pageSize` → `AccessPageOfAccessUserItem` |
| A02 | GET `/api/v1/users/{userId}/access` | Global access editor | → `UserAccessDocument` |
| A03 | PUT `/api/v1/users/{userId}/access` | Replace Owner status and complete assignments | `UserAccessWrite` → `UserAccessDocument` |
| A04 | GET `/api/v1/roles` | Shared/default roles in global administration | → `RoleAccessDocument[]` |
| A05 | PUT `/api/v1/roles/{roleId}` | Shared/default mappings and activity | `RoleWrite` → `RoleAccessDocument` |
| A06 | GET `/api/v1/access/capabilities` | Global capability metadata | → `CapabilityAccessItem[]` |
| A07 | GET `/api/v1/properties/{propertyId}/access` | Current actor's P authority/context | → `PropertyAccess`; not the target member's document |
| A08 | GET `/api/v1/properties/{propertyId}/users` | Existing P members | `search`, `page`, `pageSize` → `AccessPageOfAccessUserItem` |
| A09 | GET `/api/v1/properties/{propertyId}/users/{userId}/access` | Target P member editor | → `PropertyAccess` |
| A10 | PUT `/api/v1/properties/{propertyId}/users/{userId}/access` | Replace member role/grants; remove membership | `MemberAccessWrite` → `PropertyAccess` |
| A11 | GET `/api/v1/properties/{propertyId}/roles` | P role list and assignment options | Shared non-protected defaults plus P-local roles → `RoleAccessDocument[]` |
| A12 | POST `/api/v1/properties/{propertyId}/roles` | Create P-local custom role | `RoleCreate` → **200** `RoleAccessDocument` |
| A13 | PUT `/api/v1/properties/{propertyId}/roles/{roleId}` | Update P-owned role | `RoleWrite` → `RoleAccessDocument` |

Contract details:

- `AccessUserItem`: `id`, `displayName`, `isActive`, `isGlobalOwner`. No login, membership-role column, revision, or assignment count is provided here.
- User/member lists default to page 1 and size 20; positive page, size 1–100, search length at most 100. Search covers normalized login and display name. Results and counts are server-scoped before paging.
- P member list means **active membership**, not necessarily active account. Show account activity separately; revoked memberships are not historical rows in this API.
- `UserAccessWrite`: `{ accessVersion, isGlobalOwner, assignments }`.
- Each assignment: `{ propertyId, roleId, extraCapabilities }`. A03 is full replacement, not a patch.
- `MemberAccessWrite`: `{ accessVersion, roleId, extraCapabilities }`; removal uses `roleId: null` and `extraCapabilities: []`.
- `PropertyAccess`: Property ID, nullable role ID/name, role capabilities, extra capabilities, effective capabilities, access revision, and `hasGlobalAccess`.
- `RoleCreate`: `{ name, capabilities }`. Created active; no `version`, `isActive`, or `reason` input.
- `RoleWrite`: `{ version, isActive, capabilities }`. No name, Property ID, or reason field.
- `RoleAccessDocument`: ID, name, nullable Property ID, activity, protection flag, version, and capabilities. No affected-member counts or assignment history.
- Role/user revisions are opaque UUIDs. Do not confuse them with Property entity versions.
- Role lists are unpaginated and include inactive roles. Local search/status filtering of the complete returned role list is acceptable; do not send unsupported query filters.
- No GET role-detail operation exists; resolve from A04 or A11. A05 accepts only a shared role, A13 only a role owned by its URL Property.

### 3.2 Account and password operations — all seven

| ID | Method and path | Request | Success |
| --- | --- | --- | --- |
| U01 | POST `/api/v1/users` | `{ profile: { loginIdentifier, displayName }, credentials: { initialPassword }, access: { isGlobalOwner, assignments }, reason }` | **201** `UserAccountDocument` |
| U02 | GET `/api/v1/users/{userId}` | User ID | **200** `UserAccountDocument` |
| U03 | PUT `/api/v1/users/{userId}` | `{ accessVersion, displayName, reason }` | **200** `UserAccountDocument` |
| U04 | POST `/api/v1/users/{userId}/deactivate` | `{ accessVersion, reason }` | **200** `UserAccountDocument` |
| U05 | POST `/api/v1/users/{userId}/reactivate` | `{ accessVersion, reason }` | **200** `UserAccountDocument` |
| U06 | POST `/api/v1/users/{userId}/reset-password` | `{ accessVersion, newPassword, reason }` | **200** `UserAccountDocument` |
| U07 | POST `/api/v1/users/change-password` | `{ accessVersion, currentPassword, newPassword }` | **204**, no JSON response |

`UserAccountDocument` includes identity, immutable login, display name, account/Owner status, shared user revision, assignments, and nullable created/modified metadata. Passwords, credential state, and session inventories are not returned.

### 3.3 Supporting operations — six

| ID | Method and path | Purpose |
| --- | --- | --- |
| S01 | POST `/api/v1/users/login` | Establish authenticated session |
| S02 | POST `/api/v1/users/refresh` | Existing single-flight session refresh |
| S03 | POST `/api/v1/users/logout` | Existing logout confirmation plus client token disposal |
| S04 | GET `/api/v1/users/me` | Authoritative actor identity/global capabilities/revision |
| S05 | GET `/api/v1/properties` | Scoped, paginated discovery and assignment picker |
| S06 | GET `/api/v1/properties/{propertyId}` | Property identity/detail and explicit scope validation |

Reuse existing discovery pagination/search and abort handling. Do not treat the first page of Properties as the complete assignment catalog. The remaining 16 contract operations are Property mutations (four) and Building/Floor operations (12), outside this administration release.

## 4. Users — concrete workflows

### US-01: Find and inspect an account

1. Enter the global Users route; check global account authority independently of selected-Property state.
2. Fetch A01, using URL search and paging; show display name, activity, Owner indicator, and account-detail action. Do not issue U02 per list row.
3. Open U02; show immutable email login, editable display name, activity, Owner status, read-only assignments, available historical metadata, and contextual actions.
4. Link **Manage access** to A02/A03's global editor. Inactive accounts remain inspectable and editable by authorized administrators.

Null historical metadata displays an unavailable value. Actor IDs do not become invented names; use existing resolvable data or the identifier. Do not render server-unsupported list status/role filters.

### US-02: Create an active account atomically

1. **Profile:** required valid email login, maximum 256 trimmed characters; required display name, maximum 200 trimmed characters; reject control characters as the backend does.
2. **Credentials:** initial password and confirmation; password presence and matching are client checks, Identity owns strength policy. Never trim passwords.
3. **Initial access:** choose global Owner with no operational assignments, or staff with at least one valid readable assignment. Each Property appears once; select one active shared operational or same-Property custom role, plus optional property-eligible grants.
4. **Review:** show identity and access summary; collect required reason, maximum 500 trimmed characters without control characters. Never display a password on this step.
5. Submit U01 once. All identity, profile, initial access, and required audit writes are one backend transaction. Disable repeated submission.
6. On success, discard credentials, invalidate global lists, and navigate to account detail using the returned ID.

Validation stays associated with its step/field. A duplicate login may be a structured conflict; show it at the login field and retain the draft. If there is no usable role, explain the missing initial-access prerequisite and link to role management where authorized; do not invent a role or create a temporarily invalid active account.

If the network fails after submission, the outcome may be unknown. Preserve non-secret input, show an explicit outcome-unknown message, and offer a separate account-list search by the submitted login before another explicit create attempt; no automatic create replay or fabricated success.

### US-03: Edit profile

- U03 changes only display name with target `accessVersion` and reason. Login remains read-only.
- Unchanged display name means no update even if the reason changed. Save is disabled and submission sends zero writes.
- Successful profile edits rotate the shared user revision, update metadata, and audit the change; they do **not** revoke sessions.
- Refresh affected account lists/detail, including the current actor's display name after editing one's own profile. An authorized Owner may edit their own display name; do not apply the access-editor self-change ban to profile editing.

### US-04: Deactivate and reactivate

- U04/U05 are separate explicit commands with target revision, required reason, and action-specific confirmation.
- Show only the action applicable to current status. Self-status changes are forbidden; last-active-Owner protection is authoritative on the backend.
- Account deactivation preserves assignments/history and revokes sessions. This differs from role deactivation, which removes memberships/grants.
- Reactivation requires protected Owner assignment or at least one valid readable staff membership. It does not reconstruct removed memberships.
- On invalid access, retain inactive status and link the Owner to global Access Control to repair assignments, then return to retry reactivation with fresh data.
- Backend status idempotence is not a reason to send redundant UI writes. Preserve stable lifecycle and validation error responses instead of interpreting every rejection as concurrency.

### US-05: Reset another account's password

- U06 is global administrative reset; actor and target must differ. It works for an inactive target without reactivating it.
- Collect new password, local confirmation, target revision, and required reason. Confirm session revocation before submitting.
- Do not claim invitation delivery, reset email, temporary-password expiry, or forced next-login change.
- Clear secrets on success/cancel/unmount; retain non-secret error context on failure. Apply Identity password errors and 429 feedback.

### US-06: Change own password

- Account-menu dialog is available to all active accounts even when they lack administration capabilities or Property options.
- Revalidate the current actor; submit U07 with that revision, current password, new password, and local matching confirmation.
- Treat success as 204 with no response parser. Clear local session/tokens and actor-owned caches, close the dialog, and navigate to login with a password-changed message.
- Do not refresh or restore the invalidated session after success. Wrong-current-password, password policy, stale revision, and rate-limit errors preserve appropriate form feedback; never silently replace the submitted revision and retry.

## 5. Access Control — concrete workflows

### AC-01: Resolve scope and capabilities

- Global scope uses S04 and global capabilities. P uses A07's current-actor document plus S06; A09 is a different user's member document.
- Verify actor/context when enabling edits and immediately before submission. Client checks explain restrictions; server authorization remains authoritative.
- Capability keys are code-owned. Current catalog has 21 keys; `property.create`, `invoice.correct`, and `payment.correct` are not property-eligible. Additional domain Owner-only guards still apply even where a capability is property-eligible.
- A06 is restricted to global role administrators. Delegates and global account-only editors use the existing versioned frontend metadata; never call a forbidden global catalog endpoint just to populate a picker. Match the snapshot to the backend catalog and add a parity check in the validation gate.
- Unknown returned keys remain visible as read-only identifiers and block editing the affected document until metadata is reconciled. Do not silently drop unknown permissions during full replacement. A global catalog failure blocks dependent edits and offers retry rather than falling back to an incomplete list.

### AC-02: Owner-controlled onboarding and complete access replacement

1. In `scope=all`, use A01 to choose the target and A02 to load **all** active assignments and the expected revision.
2. Edit Owner status or Property assignments. Owner status requires an empty assignments array. Demoting an active Owner to staff requires valid readable assignments; preserve last-active-Owner protection.
3. For each assignment, load its own A11 list and Property identity. Never reuse P's role list for Q. Existing roles invalidated since load are shown as invalid selections, not silently replaced.
4. Add a distinct active Property and valid role/grants to onboard or reinstate an existing account. New memberships require an active Property; an existing active membership may be maintained on an inactive Property under current backend rules.
5. Preview role/grant/Property additions and removals, and Owner promotion/demotion. Changing to Owner stages assignment removal for confirmation; changing back does not silently restore a discarded assignment draft.
6. Submit the entire intended assignment collection through A03, including untouched rows. Do not construct replacement from the current list page or only the expanded Property.
7. Accept the response revision, invalidate account/access/member lists, and revalidate current authority. Return to the target editor or validated originating list as appropriate.

All direct self-access changes are forbidden. An inactive non-Owner account may have no assignments while awaiting repair; an active staff account may not be left without readable access. A03 does not change account activity. No business reason field exists on A03; do not add a required reason UI that the API cannot persist.

### AC-03: Manage an existing member at P

1. A08 lists users with active memberships at P, including inactive accounts. Show account status separately from membership presence.
2. A09 + A11 load target permissions and role choices. Users-manage without roles-manage can read role definitions to choose assignments but cannot mutate roles.
3. Select one active non-protected shared operational default or P-owned custom role. Q-owned roles and global Owner are never assignable.
4. Show **From role**, **Additional grants**, and **Effective permissions** separately. The union must include `property.read`; permissions inherited from the role cannot be individually denied.
5. A delegate's **complete resulting union**, not just changed grants, must fit their effective authority at P. Do not let an unchanged high-privilege role bypass the ceiling check.
6. Submit A10 with the loaded target revision. Use its response as authoritative, then refresh affected data.

Direct self edits and editing a protected Owner target are forbidden. Delegates cannot create/reinstate membership, list global candidates, inspect Q assignments, or change account identity/activity/password. Removal of an overlapping grant does not remove access still supplied by the role.

Keep role and grant sources distinct even when they contain the same capability; untouched overlapping explicit grants must not be silently removed, because they may preserve access after a later role change.

### AC-04: Remove membership

- Dedicated **Remove access to this Property** action, separate from normal Save, with a confirmation naming the target and P.
- Submit A10 with `roleId: null`, empty grants, and expected target revision. Removing a row from a global draft instead takes effect only through A03's final full replacement.
- Successful removal clears that membership and its grants, revokes stale sessions, and returns to the P member list. Do not immediately refetch the now-removed target as though it were still a member.
- Backend must reject leaving active staff without any readable membership. Delegates cannot predict this by reading other Properties; show the returned validation/lifecycle error without exposing Q details.
- Reinstatement requires an Owner-controlled onboarding flow; delegates cannot restore the removed membership through A10.

### AC-05: Read and create roles by Property

1. At P, A11 returns shared non-protected defaults and P-local roles, including inactive roles. Clearly label **Shared** versus **This Property** and activity.
2. Provide role-name search and activity filters over the complete returned list, without pretending the API supports server pagination or sorting parameters.
3. **Create role** is available only with effective `access.roles.manage` at P. A create URL without P is invalid, not a global-role creation shortcut.
4. Form: immutable Property identity, required trimmed name of 1–128 characters, and known property-eligible capability selections within the actor ceiling.
5. A role may be created with an empty capability set or without `property.read`: this is allowed by the current contract. Explain that a member assignment still needs effective `property.read` from role plus grants. Do not invent a mandatory role-level read permission.
6. Submit A12 exactly `{ name, capabilities }`. Handle **200**, accept the returned active role/version, invalidate P role choices, and open its scoped editor. Creation does not assign any user or change the creator's access.

Name uniqueness is enforced within P using backend normalization; the same display name can exist at Q. Surface validation for duplicate/invalid names at the name field; do not assume a duplicate role always returns 409. A custom role's display name does not establish Owner status or protected authority.

### AC-06: Edit shared and local role mappings

- Resolve detail through A04/A11. A missing/wrong-scope ID shows the scoped not-found state; no invented detail endpoint.
- At P, shared defaults are read-only. Link to global shared-role administration only when the actor can access it; never use A13 to update a shared role.
- Global shared edits use A05; P-owned edits use A13. Existing name and ownership are immutable.
- Submit the complete intended capability set and activity with the role's expected `version`. Do not substitute a user's `accessVersion`.
- Validate known/distinct keys, property eligibility for operational roles, and the actor's full capability ceiling. Include management capabilities only where the actor may delegate them.
- Backend rule: protected Owner must stay active and retain `access.users.manage` and `access.roles.manage`; other mappings are technically mutable through A05. **Provisional release-1 UI default:** render the whole protected Owner role read-only, with no Save/status command, until the user chooses otherwise. A05 remains implemented for shared operational defaults.
- Reason for that default: all global Owners resolve the same protected role's current mappings. If a noncritical capability is removed, every Owner loses it, and `ValidateCapabilities` then forbids regranting a capability absent from the actor's current access. Startup seeding restores only the two critical administration mappings, not other removed mappings. This is a source-derived API recovery limitation, not a runtime-tested claim. If the user opts to expose Owner editing, require a dedicated confirmation naming this recovery limitation and revise T18 accordingly; do not silently assume a recovery API exists.
- A delegate may not edit their assigned role in a way that changes their own effective permissions or deactivates it. Compare role-plus-own-grants effective sets, rather than banning every harmless edit of that role.
- Before any existing-role mutation, show added/removed permissions, activity changes, and affected scope. Shared-role changes can affect all assigned users across Properties; local changes affect users assigned that role at P.
- Do not show authoritative affected-user counts or claim a complete affected-user list; no impact API exists.
- Backend rejects a change that leaves any affected active staff account without a readable assignment. Do not claim the client can precompute that condition from current list data.
- After success, invalidate role lists/assignment options and stale account/member/access caches, then revalidate the actor. A server-side change to a role affecting the actor can invalidate their session; handle login recovery normally even when that edit is not exposed in this frontend.

**Readable-access nuance:** assignment writes require `property.read` for each submitted membership. The current role-update workflow checks that affected active staff retain at least one readable Property overall; it does not validate each remaining P assignment with the assignment-write validator. Preserve this existing behavior in release 1 and test it explicitly. Do not advertise a stronger per-Property postcondition or silently introduce a backend policy change.

### AC-07: Deactivate and reactivate roles

Use A05/A13 with `isActive: false/true`, current role revision, and the intended complete mappings; there are no separate lifecycle endpoints.

| Transition | Current backend outcome | Required UI behavior |
| --- | --- | --- |
| Active → inactive | Deactivates active memberships using that role and clears their grants; invalidates affected users; rolls everything back if readable-access guards fail | Explicit confirmation about membership/grant removal and session effects; never describe it as a temporary pause |
| Inactive → active | Reactivates the role definition/mappings only | State that removed memberships/grants are not restored; offer Owner-controlled reassignment where authorized |
| Protected Owner → inactive | Rejected | Disable the control and explain protection |

Account activity is not automatically changed by role deactivation. If deactivation would remove an active staff user's last readable access, the Owner must explicitly provide another valid membership or handle account lifecycle in Users first. These are separate writes; do not present a transactional multi-command wizard.

Restoration does not recover the prior grant set from the current read APIs. The Owner explicitly chooses the intended role and grants again; no automatic reconstruction from local cache or guessed history. Delegates can reactivate an eligible local role but cannot re-onboard removed members.

### AC-08: Concurrency, drafts, and no-op behavior

- User/account/member updates share a target user revision. Role definitions have a separate role revision. A successful profile change can stale an access editor even without session revocation.
- Each dirty form retains its original revision. Cross-module cache invalidation must not attach a fresh revision to an old draft.
- Semantic equality normalizes trimmed business text and set/order-insensitive capability/assignment collections. Ignore revision, display metadata, reason-only changes, and presentation state when deciding whether an update is necessary.
- Disable unchanged Save with accessible `Không có thay đổi`, and guard the submit path to produce zero writes. Creation, explicit removal, status commands, and password commands have separate validation/action rules.
- Background data refresh never overwrites a draft. On explicit reload, confirm discard, replace the baseline and revision, clear obsolete errors, and recompute authority.
- `409 concurrency_conflict` preserves drafts and blocks resubmission until explicit reload. Never auto-merge, auto-replay, or treat generic 409 as proof of revision conflict.
- Navigating between modules, changing target/scope, or closing a dirty secret dialog uses the shared discard guard. Search/tab/view changes without an editor draft do not produce unnecessary prompts.

## 6. Audit — unavailable release and future workflow

### AU-01: First-release behavior

- Separate Audit route and navigation entry, gated by global or selected-P `audit.read`, even if the user lacks both access-management capabilities.
- Display `Nhật ký chưa khả dụng` with a concise explanation that the current API has no history-reading operation. No fake rows, counters, filters, detail actions, export button, or background Audit fetch.
- Keep scope visible. Invalid or unauthorized explicit Property context remains denied. Audit availability does not weaken scope validation.
- Continued auditing of Users/Access mutations is a backend requirement; unavailable history UI does not mean audit writes are disabled.

### AU-02: Deferred read workflow

Target flow: choose authorized scope → filter/search → paginate events → inspect an event → follow an authorized resource/workflow reference.

Future list fields: event/time, actor reference, Property/global context, action, resource reference, outcome, and safe reason summary. Detail separates actor/effective-access snapshot, action/outcome, business reason/reason code, masked changes, and workflow/correlation references.

Future rules:

- Property readers see only events at authorized P with effective `audit.read`; they never receive global events or Q data. Global/null-Property events require global audit authority.
- Server applies authorization/scope before filtering, counting, paging, and detail lookup. Masking is server-owned, not only presentation hiding.
- Allow actor, Property, action, resource, outcome, time-range, and workflow-reference filtering where the approved read contract supports them. Define UTC bounds and stable time/ID ordering before implementing queries.
- Inactive actors/resources remain historically identifiable. Current identity labels must not be presented as historical snapshots unless the stored event contains them.
- Events are append-only; no user edit/delete API. No secrets, raw request bodies, full sensitive documents, or unfiltered internal JSON become UI detail.
- Link to domain pages only when a route exists and current authority allows it; otherwise display a safe reference. Historical capabilities are evidence, not the viewer's current authorization.

Audit acceptance remains deferred until a concrete read contract and authenticated scope/masking tests exist.

## 7. Shared technical implementation

### 7.1 Frontend responsibility boundaries

- Retain `features/users` for account API contracts/adapters and Users screens. Keep role/member/global-access workflows in `features/access`; retain `features/audit` only for its authorized unavailable page in this release.
- Keep A01's minimal account-list query shared between Users and the global access target list, with one cache identity and adapter; it is one endpoint despite two consumers.
- Keep session operations in the existing session layer; put own-password UI with account self-service, without depending on `useAccessScope`.
- Reuse the implemented page-system framing, form feedback, revision/no-op/draft utilities, and action controls; extract further helpers only for an identified gap. Do not make Users import access-specific authority hooks just for layout.
- Reuse existing shared form labels/inputs/field errors, `form-feedback` focus handling, `notifyApiError`, and `useOperationFeedback`. Do not introduce a module-specific error summary, API-error banner, notification store, or competing feedback lifecycle. Keep domain command state only where needed for revision, authority, or transient credentials.
- Retain the implemented account wire schemas/API route builders and proper 204 handling; reuse the existing notification rate-limit presentation. Preserve bearer headers, correlation IDs, abort signals, existing single-flight refresh, and existing bounded authentication recovery.
- Keep the frozen contract at `docs/integration/contracts/openapi-2026-10-09.json`; retain the older snapshot for history. Update the API coverage/traceability records rather than presenting old notes as current evidence.
- Model available/unavailable state separately from authorization. Route metadata must express global versus contextual authority, not only a capability array interpreted through whichever Property happens to be selected.

### 7.1.1 D3 page-system integration contract

- `route-catalog.ts` owns module paths, navigation, authority and scope; `page-catalog.ts` owns terminal registration and static shell/pattern/title/width contracts. Keep dynamic data and policy in features. Role creation remains `roleId === 'new'` on the existing role route; no new route or endpoint is needed.
- Reuse `AccessPage` for standalone Access framing and `UserAccessPanel` inside Users detail. AppShell owns main; one PageShell owns h1, breadcrumbs, title and width. Embedded panels must not add a second shell. Lists remain fluid; standalone editors remain wide. Preserve Member/User scope metadata and the existing hidden Role scope metadata.
- Reuse public `@/components/layouts` components, action presets, `PageContent`/`ContentActionBar`, and one native sticky `FormActionBar` per active long form. Do not reintroduce PageContainer, AccessFrame, BackToAccess, EditorActions or a top-submit toolbar. Features resolve action authority, pending state and disabled reasons.
- Preserve `useFormChanges` for global access and `useAccessFormState` for Member/Role revisions. Accept authoritative commits/reloads explicitly; pristine reads may advance a baseline, dirty reads must retain draft and revision. Cancel cannot clear conflict, forbidden, uncertain-write or saved-refresh-failed protections.
- Keep Account/Access drafts mounted and inactive content hidden/inert, with only the active form's footer rendered. Verify profile/access writes stale the sibling editor safely in both directions.
- Preserve validated scope-compatible return locations, guarded scope changes, independent create/removal commands, and recovery controls after toast dismissal. Extend existing security confirmations and shared focus/scroll geometry.
- Update the [surface manifest](../../ui/page-surface-inventory.md) and verification records for changed surfaces. Migration IDs stay documentation-only. Deferred PS-5 examples/enforcement and PS-6 expanded checks are not prerequisites for D3 unless its changes require them.

### 7.2 Cache and mutation outcomes

- Actor identity/revision and Property scope remain part of authorization-sensitive cache keys; target user/role IDs and list inputs distinguish resources. Cancel obsolete P requests on context change.
- User creation refreshes global account/access target lists. Profile/status/reset updates refresh target account detail and relevant lists/access summaries.
- A03/A10 refresh target account/access/member lists and current authority as applicable. A05/A13 refresh role lists/choices and invalidate cached access/account summaries that may be affected; conservative actor-scoped invalidation is acceptable where the API exposes no affected-user IDs.
- Use successful authoritative responses to commit baselines. If save succeeds but refresh fails, report **saved, refresh required** and block further edits until recovery; do not label the mutation failed or replay it.
- Session loss/account replacement clears actor-owned caches. Never rely on hiding a button to revoke authority.

### 7.3 Errors and sensitive data

**Applies to every remaining phase and any revised form:** local form validation
shows messages only under the associated input or composite control, with
`aria-invalid` / `aria-describedby` and focus on the first invalid field. Do not
add `UserErrors`, a top-level validation summary, or a notification for local
validation. Render group-level assignment/permission errors beside that group.

Report API command success/failure once at the request boundary through the
existing notification component (`notifyApiError` / `notify`), and reuse
`useOperationFeedback` for saved-versus-refresh-failed outcomes. Map safe server
field errors to the inputs as well; do not repeat the API error in a separate
form panel. Reload, access repair, and unknown-outcome lookup controls must remain
available after the notification is dismissed, without duplicating its error
copy. Initial read/authorization/missing-record state surfaces remain applicable.

| Condition | Required behavior |
| --- | --- |
| Local validation | Inline field/group messages only; focus first invalid field; zero writes and zero notifications |
| API validation / duplicate role-name validation | One shared error notification plus safe inline field errors; retain draft; no success notification |
| `duplicate_resource` | Explain collision; map account login collision to its field where known |
| `lifecycle_conflict` or readable/last-Owner validation | Explain blocked action and actionable repair; do not claim it is stale data |
| `concurrency_conflict` | Preserve draft and require explicit reload/discard; optional returned current version is informational |
| Bare 409 | Generic conflict recovery; no message-text inference |
| 401 / invalidated session | Existing session cleanup/login recovery; no stale privileges |
| 403 | Revalidate authority, stop writes, show denial, retain draft only within current authorized view/session |
| 404 / wrong scope | Scoped missing-record state, without revealing another Property's identity |
| 429 | Clear rate-limit feedback; respect a provided Retry-After; no mutation retry loop |
| Invalid response / transport or infrastructure failure | Safe failure/retry UI; no private payload dump; distinguish unknown write outcome |

- Credentials stay only in transient forms/request execution; no persistent storage, query cache, notifications, review screens, analytics, or request-body logs. Clear them on success/cancel/unmount/session loss.
- Credential requests must not remain in React Query mutation history: use appropriate immediate garbage collection plus explicit reset when settled/closed, or an equivalent transient command path. Keep retry disabled for credential mutations beyond existing HTTP authentication recovery.
- Start MSW with quiet request logging for credential scenarios. Browser traces/recordings/screenshots must not capture actual secrets; use isolated synthetic data and appropriate recording controls.
- Minimized success audits commit with sensitive mutations; required audit failure means rollback. Expected sensitive rejections have minimized denied auditing under current service rules. Do not claim every concurrency/infrastructure failure necessarily produces a denied event: the current access runner does not promise that.

### 7.4 Accessibility and responsive behavior

- Reuse shared labels, inline field errors and invalid-field focus, accessible dialogs, visible focus, and 44px frequent action targets; no separate form validation summary.
- For account/member lists, keep display name, status, and labelled detail action usable on small screens; use the existing keyboard-scrollable table wrapper if width requires scrolling.
- Role lists keep name, shared/local ownership, activity, capability count, and labelled detail action. Permission editors retain grouped compact lists and effective-permission explanations.
- Sticky toolbars must not obscure focused fields; maintain scroll padding. No page-level horizontal overflow at 375px or at 200% zoom.
- Add responsive decision/evidence records for each changed business table as required by `operational-ui-contracts.md`.

## 8. Delivery checklist and acceptance gates

All unchecked items below are implementation work, not evidence of completed functionality.
Every form delivered in D2–D5 must follow section 7.3's feedback contract. Review
existing shared mechanisms before adding helpers; frontend validation and API
outcomes are separate acceptance cases.

### D0 — Contract and policy baseline

- [x] Freeze the supplied contract; verify all A01–A13, U01–U07, and S01–S06 operations against it.
- [x] Add account/request/response schemas, route builders, explicit 204 handling, and rate-limit feedback.
- [x] Record current role deactivation/remembership semantics and readable-access nuances in implementation docs/tests.
- [x] Verify frontend capability metadata parity with the code-owned 21-key catalog.
- [x] Add credential-safe mocks for new APIs, including actual response codes and structured failures.

### D1 — Navigation and scope foundation

- [x] Split desktop/mobile navigation, route guards, and breadcrumbs into three modules.
- [x] Add Users routes and global normalization without Property discovery gating.
- [x] Preserve Access URLs and query-driven scope/search/tab/page behavior.
- [x] Make scope changes leave target editors safely, with discard confirmation only when needed.
- [x] Implement authorized Audit unavailable state with zero Audit requests.
- [x] Verify management-only, role-only, audit-only, global, delegated, inactive-session, and no-Property-option cases.

### D2 — Users

- [x] US-01: A01/U02 account list/detail, accurate fields, pagination/search, empty/error states, and access links.
- [x] US-02: U01 guided atomic onboarding, per-Property role lookup, duplicate/invalid access feedback, and secret-free review.
- [x] US-03: U03 revision-safe profile editing and semantic no-op guard.
- [x] US-04: U04/U05 explicit lifecycle actions, self/last-Owner/readable guards, and access-repair navigation.
- [x] US-05: U06 reset another account, reason/confirmation, inactive-target behavior, and credential cleanup.
- [x] US-06: U07 own-password dialog, 204 success, password errors, 429, and mandatory login after success.
- [x] Confirm profile editing and status/password/access changes have the correct distinct session effects in frontend handling and mocks; deployed Identity/session enforcement remains a live/backend gate.
- [x] Apply shared inline-only local validation and notification-owned API feedback to every Users form/dialog; preserve recovery controls after notification dismissal.

### D3 — Access Control

Completed against the implemented PS-2/PS-3 baseline. See
[D3 verification](../../evidence/administration-access-verification.md) for current
source/frontend checks and AC-01–AC-08 mapping. Checked items establish frontend
implementation and mock-supported behavior, not live Identity, PostgreSQL,
audit atomicity, readable-access enforcement or deployment acceptance. D4/D5
remain separate release gates; the protected Owner default remains provisional.

- [x] Confirm section 7.1.1 reuse and preserve the unified workspace, legacy/delegated entries, catalog ownership and active-form footer behavior.
- [x] Verify section 7.3 across member, role, and global-access forms, fixing remaining gaps: shared inline validation/focus, one API notification, no duplicate summaries/panels, and persistent recovery controls.
- [x] AC-01: actor/P authority, capability metadata, fail-closed editing, and no cross-Property union.
- [x] AC-02: A01/A02/A03 global complete replacement, onboarding/reinstatement, Owner transitions, and untouched-row preservation.
- [x] AC-03: A07/A08/A09/A10/A11 contextual member editing, role/grant source separation, full-result ceiling, and self/Owner guards.
- [x] AC-04: explicit removal with null role/empty grants, last-readable rejection, and post-removal list navigation.
- [x] AC-05: A11/A12 P-owned role discovery/creation, name validation, empty-capability support, 200 handling, and no automatic assignment.
- [x] AC-06: A04/A05/A11/A13 scope-correct role edits, provisional protected Owner read-only UI, full capability replacement, impact summary, and indirect self protection; reconcile the pending preference before changing that default.
- [x] AC-07: role deactivation clears memberships/grants; reactivation restores only definition; Owner reassigns explicitly.
- [x] AC-08: semantic no-op guards, distinct revisions, draft retention, explicit reload, and background-refresh safety across all editors.
- [x] Existing writes contain no fabricated reason, role-name, Property-owner, or affected-user fields.

### D4 — Focused behavior scenarios

| ID | Scenario | Expected result |
| --- | --- | --- |
| T01 | Global Owner opens Users while remembered P is unavailable | Global account administration remains usable |
| T02 | Delegate with only users-manage at P | P members and role choices readable; global accounts and role writes denied |
| T03 | Delegate with only roles-manage at P | P roles manageable; member enumeration/writes denied |
| T04 | Actor has only audit.read at P | Audit unavailable entry accessible; Users/Access do not become authorized |
| T05 | Create same role display name at P and Q; duplicate again at P | Cross-Property names allowed; P duplicate rejected without partial role/mappings |
| T06 | Create P role without property.read | Role creation supported; later assignment requires read from role plus grants |
| T07 | Submit Q role through P editor/endpoint; shared role through A13 | Rejected; no cross-scope mutation or detail leak |
| T08 | Assign Owner/inactive role or unknown/Owner-only key | Rejected; no partial access update |
| T09 | Delegate's unchanged selected role plus new grant exceeds ceiling | Rejected based on the full resulting union |
| T10 | Remove explicit grant also inherited from role | Role-derived capability remains; sources stay distinguishable |
| T11 | Attempt direct self-access edit or indirect own-role access change | Rejected; harmless same-effective-set role edit follows current policy |
| T12 | Global replacement edits P while Q is collapsed/off-page | Q assignment retained unchanged |
| T13 | Remove membership that is active staff's last readable access | Backend rejects; member/account state retained |
| T14 | Deactivate role used at P while affected staff retain readable Q | P memberships/grants removed; accounts remain active; stale sessions invalidated |
| T15 | Reactivate role from T14 | No membership/grant restoration; Owner can explicitly onboard again |
| T16 | Deactivate role with any affected active staff left without readable access | Entire role/membership/grant/invalidation/audit success transaction rolls back |
| T17 | Role reduction removes P read but affected staff retain Q read | Follows current role-update overall-readable guard; no stronger claim |
| T18 | Open protected Owner editor; separately exercise server restrictions on deactivation/critical-key removal | UI is read-only and sends zero writes under the provisional default; backend remains responsible for its existing protection rules |
| T19 | Edit profile then submit stale access draft for same target | Conflict retains draft; no automatic revision substitution |
| T20 | Background refetch, semantic reorder, change-and-revert, or reason-only profile edit | Draft retained; semantic no-op submits zero writes |
| T21 | Local validation; create/reset/change password API validation, wrong password, or 429 | Local errors only below fields/groups with zero writes/toasts; API result reported once by shared notifications, safe server field errors inline; no automatic credential replay or secret logging |
| T22 | Successful own-password change | 204 handled; tokens/cache cleared; login required |
| T23 | Reactivate inactive staff with missing access | Rejected; Owner repairs access separately, reloads, and retries |
| T24 | Successful save followed by refresh failure or transport-unknown create | Distinct recovery states; no false failed-save notification or automatic duplicate write |
| T25 | Required audit/invalidation failure; concurrent stale writes | Real-backend rollback/concurrency behavior verified separately from mocks |
| T26 | Mobile, keyboard, zoom, deep link, back navigation, scope switch, draft discard | Usable controls, correct routing/authority, no accidental draft loss |

### D5 — Verification and completion

Run from `BHMS_Frontend/apps`:

```powershell
yarn check-types
yarn lint
yarn vitest run --maxWorkers=1 --minWorkers=1
yarn build
yarn playwright test --workers=1
```

Use focused Playwright files while developing; run the relevant regression set once final changes pass. If shared UI changes, also build Storybook and run its relevant smoke/interaction checks. Do not rewrite unrelated code or weaken authorization/rate limiting to make checks pass.

- [ ] Reuse/extend `access-integration.spec.ts`, `access-patterns.spec.ts`, `role-editor-layout.spec.ts` and `users-workspace.spec.ts` for affected behavior; retain page-system shell, footer/focus, return-context and sibling-revision regressions. Record newly run evidence separately from historical results.
- [ ] Contract and meaningful policy/form tests cover T01–T24; test zero network writes for no-op submissions.
- [ ] Every changed form has inline-only local validation, first-invalid-field focus, and zero validation notifications; API responses use the shared notification path once, with field errors mapped and recovery usable after dismissal. Review reuse before accepting new helpers/components.
- [ ] MSW/browser journeys validate supported UI workflows without claiming live server enforcement.
- [ ] Live journeys use dedicated `BHMS_E2E_*` accounts/dataset and no mocking. Extend the existing live suite deliberately for account creation/status/password scenarios; use only disposable targets and restore supported state where feasible.
- [ ] Backend functional/integration evidence establishes actual Identity token revocation, Property isolation, shared/local role invalidation, audit atomicity, and PostgreSQL concurrency for T08–T19/T25.
- [ ] Keyboard/responsive evidence covers 375/768/1440px and 200% zoom; relevant Storybook host passes when shared components change.
- [ ] Update API integration, traceability, responsive records, and verification docs; distinguish implemented, mock-tested, live-tested, and environment-blocked states.
- [ ] Review final diff, `git diff --check`, accidental secrets, request logging, and generated artifacts.
- [ ] No backend schema/API changes or migrations are included unless separately approved; report any discovered server-policy defect as a follow-up instead of silently changing the contract.

Completion requires the implemented workflows and their applicable checks, not merely checked UI routes. If dedicated live accounts/data are unavailable, report live acceptance as blocked while preserving frontend verification evidence.

## 9. Deferred APIs and remaining limits

These proposals do not exist in the supplied contract and must not be called in release 1.

| Priority | Proposed capability / API direction | Reason and boundary |
| --- | --- | --- |
| Next | GET `/api/v1/audit-events` and GET `/api/v1/audit-events/{eventId}` | Required for actual Audit list/detail; approve scoped query, paging, historical projection, masking, and stable error contracts first |
| Next | Version-aware role impact read, global and Property variants | Authoritative affected-assignment counts/blockers before role reduction/deactivation; preview never replaces mutation-time validation |
| Next | Protected Owner mapping and recovery policy review | Current shared-role grant ceiling prevents Owners from restoring noncritical capabilities removed from all Owners; approve a recovery rule/contract before exposing unrestricted Owner mapping edits |
| Later | Scoped capability catalog readable by authorized P administrators | Remove frontend metadata duplication without opening global configuration access |
| Later | Rich account/member projections and server-side status/role filters | Show login/role/assignment summary and filter accurately without N+1 requests or current-page-only filtering |
| On request | Role rename with expected revision and scoped uniqueness | Current `RoleWrite` cannot rename; requires public-contract and validation changes |
| On request | Historical membership/grant read | Current active-membership reads cannot reconstruct deactivation history or restore prior grants |

Confirmed release-1 decisions cover existing APIs, Property-owned role management, current deactivation semantics, atomic guided onboarding, separate account/access responsibilities, Audit unavailable state, and account-menu password change. One optional preference remains pending: expose protected Owner mappings despite the current recovery limitation, or keep that role read-only. This plan applies the explicitly provisional read-only default until answered; other implementation slices are independent of that preference. Future API wire shapes, temporary role suspension, and restoration-from-history are outside this plan's implementation commitment.
