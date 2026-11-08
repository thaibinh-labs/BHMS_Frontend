> Structure final polish, 2026-10-30: three-field Room/Add tiles, shared Floor Tabs,
> true-empty Floor presentation and compact Building filters refine the existing explorer.
> API, query-key and mutation contracts remain unchanged. See
> [current verification](../evidence/structure-explorer-final-polish-verification.md).

> Minimal Structure refinement, 2026-10-30: Structure now uses separate infinite-query
> cache families and existing paginated APIs for explicit 20-record progressive reads.
> Rooms/Detail/form-selector cache shapes and mutation contracts remain unchanged.
> Valid old page URLs remain bounded anchor entries. See [refinement evidence](../evidence/minimal-structure-refinement-verification.md).

> Flexible location update, 2026-10-30 (P2–P6 frontend): Room schemas require paired
> Building/Floor locations and non-empty UUIDs. API inputs/cache keys support
> `independentOnly`, with false equivalent to omission; read location filters remain
> independent. URL/filter controls, explicit form location modes, draft-safe Floor creation
> and the paginated Structure explorer are implemented. Structure offers creation and
> Detail navigation; editing/lifecycle remain on Detail and existing Rooms Quick View.
> Current local runtime connectivity and authenticated release acceptance remain pending.
> See the [P2–P6 record](../evidence/flexible-room-location-p2-p6-verification.md) and
> historical [P0/P1 record](../evidence/flexible-room-location-p0-p1-verification.md).

> Phase 3 update, 2026-10-29: optional location navigation shares paginated Building/Floor
> reads; Room preview/editor shares the current detail and mutation contracts. There are
> no new endpoints, payload fields, permissions or database changes. See
> [Phase 3 verification](../evidence/room-workspace-phase-3-verification.md) for execution
> evidence and separate live/manual acceptance boundaries.

> Operational workspace update, 2026-10-29: Property Room operations use one workspace
> with Rooms/Structure/Information modes. Building/Floor detail pages retain configuration
> and link to scoped Rooms. The earlier inline Structure management is superseded by the
> 2026-10-30 explorer. The existing six property-scoped
> Room APIs and mutation contracts are unchanged. No aggregate/global discovery API was added.
> See [workspace verification](../evidence/room-workspace-verification.md).

# I0–I2 integration record — 2026-10-06

Room browsing refinement, 2026-10-29: six Room adapters now have frontend consumers.
Property has All rooms/Structure tabs; Building and Floor details embed scoped Room
lists. Namespaced Room filters preserve hierarchy filters, shared controls replace native
ad hoc controls, and contextual creation retains its source return. See the
[Room verification record](../evidence/room-browsing-refinement-verification.md) and
[remaining integration checklist](../implementation/plans/room-api-integration-plan.md).
This supersedes historical Room-unavailable statements below; authenticated live
acceptance remains separate.

Form feedback update, 2026-10-26: Property, Building, Floor, Users and Access forms
use notifications and field errors without inline recovery panels or manual reload,
structure-inspection and retry-unlock actions. This supersedes the form recovery controls
described in the older sections below. Permission, stale-revision and uncertain-write guards
remain enforced; reopen an editor or refresh the page to load current data. Hierarchy dialogs
fetch a fresh record after authorization on opening.

Audit nested v1 update, 2026-10-25: list items and detail.event require nested actor,
resource and nullable property objects. Current labels are explicitly read-time data; recorded
references and actorAccessSnapshot remain evidence. The snapshot owns isRedacted; the previous
root actor/isActorAccessRedacted and flat summary identity fields are removed. No older-response
fallback or directory/cache name resolution is supported. Requests and cursor pagination remain
unchanged. Event/detail query keys carry nested-v1 to isolate incompatible cached data.
This is a coordinated breaking backend/frontend cutover requiring reload and joint rollback.
See the [current backend contract](../../../BHMS_Backend/docs/integration/audit/audit-read-api-contract.md).
Local acceptance and deployment are recorded separately.

Previous baseline (superseded response shape):

Audit usability update, 2026-10-24: list/detail accept the optional nullable
`actorDisplayName` from the current backend contract. Event names use the supplied
current name; an explicit null does not reuse a stale picker name. Older responses
retain the existing remembered-name/ID fallback. Audit-owned Vietnamese labels
resolve exact codes before English API labels and raw-code fallback, across filter
options, applied filters, results and detail. Documented change fields/statuses/
markers receive contextual translations; custom text, unknown values, redaction,
empty/null distinctions and packed access histories retain their evidence semantics.
Routes, requests, cursor handling and actor/access-version/Property cache boundaries
are unchanged. See the [usability verification record](../evidence/audit-read-usability-verification.md)
for executed checks and the separate live-acceptance boundary.

Audit update, 2026-10-22: A0-A5 implement and frontend-verify all four released Audit read workflows:
scoped history, actor lookup, filter metadata, and URL-linked event inspection.
The UI redesign uses `/app/audit/:eventId`, a shared transient list/detail session,
shared filter controls, and structured detail sections; see the current verification record.
Property, Building, Floor, User and Role detail screens expose authorized history
links. The supplied 52-operation baseline now has 46 operations with frontend
consumers; six Room operations remain pending. Mock browser, unit, type, lint,
boundary, generator, build and Storybook gates pass. Authenticated live acceptance
is blocked on approved isolated fixtures and remains A6.
See the [Audit plan](../implementation/plans/audit-api-integration-plan.md) and
[verification record](../evidence/audit-api-integration-verification.md).
The dated 42-operation records below retain their original contract boundary.

Hierarchy update, 2026-10-11: all 42 frozen operations have supported frontend
consumers. Building/Floor list/detail/create/edit/lifecycle workflows extend the
Property baseline below. Scoped identity checks, accepted revisions, ancestor
rules and explicit recovery are covered by focused tests and frontend acceptance.
See [hierarchy acceptance](../evidence/hierarchy-frontend-acceptance.md) and
[operation coverage](hierarchy-api-coverage.md). This does not close authenticated
live, database/audit or Room-dependent acceptance.

Property checkpoint, 2026-10-11: the supplied 42-operation contract is frozen and
exhaustively inventoried. Property directory/detail, create, edit and lifecycle
workflows are implemented, plus the nested Building read list (31 operations
with frontend usage total). Hierarchy navigation no longer depends on the first
100 discovery records. See [Property verification](../evidence/property-management-verification.md)
and [operation coverage](hierarchy-api-coverage.md). Building commands/detail,
Floor workflows and required live acceptance remain pending. This supersedes
Property mutation exclusions in the historical integration slice below.

Current update, 2026-10-11: page-system PS-0–PS-4 is implemented, including the
unified Account/Access workspace with separate writes. D3 completes Access feedback,
protected Owner read-only presentation, unknown-permission blocking, local Role
filters and change previews on that baseline. See [D3 verification](../evidence/administration-access-verification.md).
The D2 and I0–I2 descriptions below remain dated historical evidence; current
frontend checks do not establish live backend acceptance. APIs are unchanged.

Update 2026-10-09: [D0/D1 administration foundation](../evidence/administration-foundation-verification.md)
adds the frozen account contract, adapters/mocks, and separate Users, Access Control,
and Audit route foundations. D2 Users workflows are now implemented; see the
current D2 record below. The I0–I2 record below is
historical evidence for its original slice.

The implementation preserves React 18/Vite, existing shared primitives and
Vietnamese product copy. Starting frontend commit: `d951a87`. Property discovery
and selected access are prerequisites; Property mutations, hierarchy screens,
account provisioning/lifecycle, audit history, and unsupported modules are excluded.
Backend and specifications are inspected sources; neither repository is changed.

## D2 Users integration (2026-10-09)

Users now consumes A01 and all seven account/password operations U01–U07.
`/app/users`, `/app/users/new`, and `/app/users/:userId` require global
account authority independently of remembered Property state. Account detail
summarizes assignments and links to the separate global access editor.
Creation performs one final POST after per-Property role validation. Profile,
status, and reset use the loaded target revision; conflicts preserve drafts
until explicit reload. Profile writes preserve sessions. Own-password success
handles 204, clears tokens/cache locally without logout/refresh, and requires login.
Credential commands use transient API calls outside mutation history.
Local validation stays beside fields without a separate summary or notification.
API command outcomes use the shared notification helpers, while explicit recovery
controls remain available after notification dismissal.

See [D2 Users verification](../evidence/administration-users-verification.md) for focused
tests, responsive decisions, and live/backend evidence limits. D3 Access completion
and Audit reads are not added by this slice.

## Inspected contract and ownership

The live unauthenticated OpenAPI document was inspected at
`https://localhost:7296/openapi/v1.json` on 2026-10-06 and frozen as
[openapi-2026-10-06.json](contracts/openapi-2026-10-06.json). It contains 35 operations
on 26 paths. Contract inspection used a shell certificate bypass only; live
browser tests retain HTTPS verification. This is contract evidence, not authenticated
integration evidence.

| Operations | Frontend ownership / boundary |
|---|---|
| POST `/api/v1/users/login`, `/refresh`, `/logout`; GET `/api/v1/users/me` | Existing HTTP SessionPort; I0 extends revalidation and error/cancellation handling |
| GET `/api/v1/properties`, `/api/v1/properties/{propertyId}` | `features/properties/api`; read-only discovery/detail used by Header and assignment picker |
| GET `/api/v1/properties/{propertyId}/access` | I1 current-actor context; never use it as the target member document |
| GET `/api/v1/users`; GET/PUT `/api/v1/users/{userId}/access` | I2 global users, Owner complete replacement; payload includes untouched assignments |
| GET `/api/v1/roles`; PUT `/api/v1/roles/{roleId}` | I2 shared defaults / protected Owner; global management only |
| GET `/api/v1/access/capabilities` | Owner catalog; requires global `access.roles.manage` |
| GET `/api/v1/properties/{propertyId}/users`; GET/PUT `/users/{userId}/access` below that Property | I2 existing-member administration with contextual `access.users.manage`; responses include the member's `displayName`, shown in the removal confirmation |
| GET/POST `/api/v1/properties/{propertyId}/roles`; PUT `/roles/{roleId}` below that Property | I2 local roles; reads allow either access administration capability; writes require `access.roles.manage` |
| POST/PUT Property and POST deactivate/reactivate (4 operations) | Outside implementation |
| Building 6 / nested Floor 6 operations | Outside implementation; no hierarchy/Room UI unlocked |

No role-detail endpoint exists. Detail editors resolve a role from the appropriate
role-list response. No reason field is added to access writes.

Backend supplements inspected alongside OpenAPI:

- `BHMS_Backend/src/Web/Endpoints/AccessAdministration.cs`, `Properties.cs`,
  `Users.cs`, application Property queries/validators, and
  `src/Infrastructure/Identity/Access/AccessService.*.cs` define read/write boundaries.
- `BHMS_Backend/docs/api-error-contract.md` defines stable `code`, safe correlation
  IDs, and optional `currentVersion`. Handle `resource_not_found`,
  `duplicate_resource`, `lifecycle_conflict`, and `concurrency_conflict` even where
  OpenAPI does not enumerate their responses. A bare 409 remains generic; titles
  never determine concurrency behavior.
- Integer wire values accept numeric/string integers; Property version is uint32.
  User access / Role revisions remain opaque UUID strings. Reject malformed
  responses without embedding private payloads in errors.
- Current actor supplies only identity/global authorization/revision. Selected
  Property access supplies role-derived, additional, and effective capabilities.
  Discovery is server-scoped before filtering/pagination, not globally gated staff UI.
- Complete replacement, direct/indirect self guards, protected Owner, readable
  membership, and delegated ceilings are enforced by the backend. Frontend
  validation assists users; it does not prove server enforcement.

Business sources: `BHMS_Specifications/00-foundation/decision-log.md` DEC-074 and
`01-domain/user-permission-audit-specification.md` REQ-PERM-001–016. Property-owned
custom roles are current P1, superseding older custom-role exclusions.

## Runtime and interaction

Authenticated actor → actor/revision-scoped discovery → explicit URL selection
or actor-specific remembered/default choice → authoritative Property access →
shared route/navigation/action policy. Owner defaults to `scope=all`; staff use
`propertyId=P`. Invalid explicit IDs stay denied; remembered revoked choices can
fall back to server ordering. Staff with no options receive an explicit empty state.
Login preserves query context. Filter resets preserve Header-owned Property scope.

Queries consume abort signals. Context switches cancel obsolete Property requests;
logout/account replacement clears actor-owned cache. Reads retry one transient
failure; invalid contracts, authorization/business errors and cancellations do not
retry. Mutations never automatically retry business failures; the pre-existing
one-time 401 authentication recovery remains in the HTTP boundary.

Editors revalidate actor/context before opening for writes and again before
submission. Full role-plus-grants outcomes must fit delegated authority. Shared
roles are read-only in Property views; existing names are immutable. Owner-critical
capabilities/activity and direct self access are protected. Destructive membership,
role activity and Owner-status changes require confirmation. Conflict drafts remain
intact until the user explicitly reloads and confirms discard. Success invalidates
affected data and revalidates access; server session invalidation uses the existing
authentication flow. Switching context from a detail returns to `/app/access`.

Dedicated routes: `/app/access`; `/users/:userId?scope=all`,
`/members/:userId?propertyId=P`, `/roles/:roleId` with explicit context, and
`/roles/new?propertyId=P`, all beneath `/app/access`.

UI decisions apply `ui-ux-pro-max` error-summary/keyboard/touch guidance to existing
DESIGN.md tokens: visible labels, linked/focused error summaries, announcements,
44px discovery choices, keyboard-controlled search/popover, module grouping and
separate role-derived permissions versus additive grants with effective preview.
On small screens the Header brand uses its mark so the selector stays usable.
No new palette, font or animation framework is introduced.

## Verification and checkpoint acceptance

Implementation exists for I0, I1 and I2. **No checkpoint is marked complete** until
its relevant authenticated live journeys pass. Mock-backed browser checks are
explicitly separate from live checks.

Local verification on 2026-10-06:

- `yarn check-types` — passed.
- `yarn eslint src --ignore-path .gitignore` — passed.
- `yarn vitest run --maxWorkers=1 --minWorkers=1` — 167 tests passed.
- `yarn build` — passed; Vite reported the existing large-chunk advisory.
- `yarn playwright test --workers=2` — 23 mock-backed tests passed, including
  375/768/1024/1440px responsive and light/dark coverage.
- `yarn build-storybook` and
  `yarn playwright test --config playwright.storybook.config.ts` — build passed
  and 3 Storybook smoke tests passed. Storybook emitted dependency/deprecation,
  missing optional asset, and bundle-size advisories.
- `yarn playwright test --config playwright.live.config.ts` — blocked at the
  configuration preflight; the 3 authenticated journeys were skipped because
  the required environment configuration is absent. This is not live evidence.

The separate `apps/playwright.live.config.ts` disables API mocking and uses
localhost origin, environment-supplied credentials and an isolated pre-provisioned
dataset. It does not provision accounts, migrate schemas, reset access or relax
HTTPS/CORS. See [live test setup](live-integration-testing.md).

Current blocker: these variables were absent: `BHMS_E2E_OWNER_EMAIL`,
`BHMS_E2E_OWNER_PASSWORD`, `BHMS_E2E_DELEGATE_EMAIL`,
`BHMS_E2E_DELEGATE_PASSWORD`, `BHMS_E2E_PROPERTY_ID`, `BHMS_E2E_MEMBER_ID`,
`BHMS_E2E_MEMBER_GRANT`, and `BHMS_E2E_DATASET`. OpenAPI is reachable, but this
does not establish browser certificate trust, authenticated API behavior, or a
dedicated dataset. Live Owner and delegated journeys, server stale-session
handling, escalation/protected/readability rejection and concurrency must be
recorded before I0–I2 receive live acceptance.
