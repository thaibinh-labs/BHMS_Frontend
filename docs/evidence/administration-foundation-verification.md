# Administration foundation — D0 and D1

Date: 2026-10-09. Target: `BHMS_Frontend/apps`.

D0 establishes the account API contract and policy fixtures. D1 separates Users,
Access Control, and Audit navigation and authorization. Account forms and account
management workflows remain D2 work. The existing Access editors remain available;
their planned D3 policy, confirmation, and no-op improvements are not claimed here.
No backend, database, or specification repository was changed.

## Contract baseline

- [Frozen supplied OpenAPI](../integration/contracts/openapi-2026-10-09.json): 42 operations,
  31 paths, copied without modifying its bytes. SHA-256:
  `5F5288F65FBC16ED1262661AA88EB7458A3422D6F052D6400BB5F3AE06C80E6B`.
- [Frozen backend capability catalog](../integration/contracts/capability-catalog-2026-10-09.json):
  21 code-owned entries, including module/action/Property eligibility. The snapshot
  identifies its backend source and source hash. Frontend parity is checked against
  this independent snapshot, rather than against frontend-derived fixtures.
- [Contract tests](../../apps/src/lib/administration-contract.test.ts) check the
  method, public route builder, and success status of every A01–A13, U01–U07, and
  S01–S06 operation in the plan: 26 operations. They also check all six account
  request/response schema shapes and catalog parity.
- [Account API adapter](../../apps/src/features/users/api/users.ts) implements
  creation, detail, profile update, deactivation, reactivation, reset-other-password,
  and change-own-password. It parses required response fields, UUID revisions, and
  nullable historical account metadata. Password values are never trimmed. U01
  expects 201; U07 accepts an empty 204 response without parsing a document.
- HTTP 429 maps to a distinct safe notification/state. `Retry-After` supports
  nonnegative integer seconds and standard HTTP dates; malformed values are ignored.
  Commands are not retried and 429 does not trigger token refresh. This foundation
  supplies feedback, not a countdown or automatic resubmission workflow.

## Navigation and authority

| Module | Routes | Authority and behavior |
|---|---|---|
| Users | `/app/users`, `/app/users/new`, `/app/users/:userId` | Active actor, server-resolved global Property access, and global `access.users.manage`. Authorized routes normalize to `scope=all`, remove `propertyId`, retain other list parameters, and perform no Property discovery/detail/access requests. They currently show explicit D2 placeholders. |
| Access Control | Existing `/app/access` and user/member/role editor paths | Global authority or selected-Property effective `access.users.manage` / `access.roles.manage`. Existing action-specific editor guards remain authoritative. |
| Audit | `/app/audit` | Global or selected-Property `audit.read`, independently of Access management permissions. Authorized users see the unavailable state and selected scope. No Audit endpoint is called. |

The route catalog drives both desktop and mobile navigation, module authorization,
and breadcrumb labels. Availability does not bypass administration authorization.
Inactive actors cannot use the administration routes. A Property delegate with
`access.users.manage` cannot administer global accounts.

Users displays a fixed global scope label instead of a Property selector. Visiting
Users preserves the actor's remembered Property; contextual navigation may restore
that choice, with authority validated at the destination. Remembered state never
establishes authorization. Explicit invalid/unauthorized Property context is not
substituted with another Property.

Access details carry a validated `returnTo` list URL preserving `tab`, `q`, and
`page` in the same scope. Successful local-role creation retains that return
context. External targets, incompatible scope, unknown parameters, and fragments
fall back to the current scope's Access list. Scope switching removes stale target,
list, and return parameters, leaves the editor, and uses the existing dirty-draft
discard guard. Clean editors switch without a discard prompt.

## Mock policy and credential boundaries

[Account handlers](../../apps/src/testing/mocks/user-handlers.ts) simulate the new
APIs using transient profile/access fixtures. Creation validates every assignment
before committing either fixture. Created accounts participate in the existing
global and Property lists. Structured failures include validation, duplicate,
missing target, forbidden, stale revision, and lifecycle conflicts.

- Profile edits rotate `accessVersion` and metadata but preserve the current mock
  session. Status/password/access changes invalidate affected mock session revisions.
- Status and administrative password reset reject self-targeting. Status commands
  preserve assignments; reset preserves inactive status. Staff reactivation requires
  readable access. Last-active-Owner protection remains represented in fixtures.
- Role deactivation removes memberships **and their explicit grants**. Reactivation
  restores only the role definition. Owner-controlled onboarding/reassignment is
  required; it is never automatic.
- A role update must leave each affected active staff user readable access somewhere.
  An individual assignment write must supply effective `property.read` at that
  Property. These are different invariants and have separate tests.
- Passwords and reason text are not stored in profile/access fixtures or returned in
  documents. Browser MSW request logging is quiet. Response parse failures do not
  attach private response documents.

Mocks are UI simulations, not an Identity implementation: they retain four fixed
demo sign-ins with `demo`, use a synthetic eight-character new-password check,
and do not enable login as newly created accounts or persist password changes.
They provide no database transactions, audit persistence, real refresh-token
revocation, concurrent writes, or rate-limit enforcement. The 429 response is
injected in HTTP tests; deployed Identity owns password strength rules.

## Verification

Commands run from `apps`:

| Check | Evidence |
|---|---|
| `yarn check-types` | Passed; production build also runs TypeScript. |
| `yarn lint` | Passed. |
| `yarn vitest run --maxWorkers=1 --minWorkers=1` | Final full suite: 334 passed / 37 files. |
| `yarn build` | Passed; existing bundle-size and Browserslist advisories remain. |
| `yarn build-storybook` | Passed; existing build advisories remain. |
| Existing shell browser suite | 10 passed in the initial combined run. |
| `yarn playwright test e2e/administration-foundation.spec.ts e2e/access-integration.spec.ts --workers=2 --reporter=list` | Final rerun: 20 passed, including role creation, dirty scope switching, conflict recovery, and the new module routes. |
| `yarn playwright test e2e/administration-foundation.spec.ts --workers=2 --reporter=list` | 5 passed: global scope isolation, three module entries, zero Audit API requests, delegated deep-link denial, clean scope switch, responsive views. |
| Final 375px browser follow-up | Passed after reducing the fixed scope label's mobile padding; changed-source lint also passed. |
| `yarn playwright test --config playwright.storybook.config.ts administration-state.spec.ts shared-components.spec.ts` | 4 passed, including safe 429 feedback and shared states/shell. |
| `git diff --check` | Passed. |

Browser evidence uses Microsoft Edge with MSW. New route checks cover 375/768/1440px
and a 1440px-at-200% reflow equivalent (720px CSS viewport), consistent with the
existing role-editor test strategy. This is viewport reflow simulation, not proof
of native browser zoom. Screenshots are generated in ignored `apps/test-results`;
mobile Users, desktop Audit, and reflow Users were visually inspected for layout,
readability, and horizontal overflow. The fixed scope uses shorter mobile copy
with the full accessible label.

The initial new browser harness incorrectly counted lazy JavaScript imports as
Audit calls and applied CSS zoom rather than viewport reflow. Those assertions
were corrected; they did not identify an application authorization defect.

Final source review aligned account-text validation with the backend: reject
control characters in the original value before trimming surrounding spaces.
The added regression check covers leading/trailing controls and ordinary spaces.

Authenticated live integration was not run. Mock checks do not establish deployed
authorization, Identity behavior, PostgreSQL concurrency, or audit atomicity.

## Remaining implementation

- D2 is now implemented; see [Users verification](administration-users-verification.md)
  for account workflows, credential handling, and current verification boundaries.
- D3: complete Access editor policies, deactivation impact/confirmation, protected
  Owner UI preference, semantic no-op handling, and explicit reassignment journeys.
- Audit history requires a separately agreed read API. The current unavailable
  state intentionally offers no filters, exports, or invented results.
- Preserve the confirmed role lifecycle semantics and keep the provisional Owner
  UI preference separate from approved backend policy.
