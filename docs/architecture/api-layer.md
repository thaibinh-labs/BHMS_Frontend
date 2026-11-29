# BHMS API layer

Current integration includes session, global Users with access administration, and Property/Building/
Floor workflows. Earlier session-only guidance is historical. Use
[current integration](../integration/current-api-integration.md) and released
backend/specification contracts. Dated OpenAPI snapshots do not authorize new
endpoints. Audit A0-A4 consume all four released Audit reads, including on-open event
inspection. Detail identity and scope are validated before adoption. See the
[Audit evidence](../evidence/audit-api-integration-verification.md).

## Contract checks

Every route and Zod schema is checked against the newest frozen OpenAPI document in
`docs/integration/contracts`. Each module lists its operations and its request and response
schemas in `api/<name>-openapi.test.ts` (administration in `lib/administration-contract.test.ts`)
through `describeOpenApiContract` from `src/testing/openapi-contract.ts`:

- The operation list must equal the snapshot operations the module owns. `operationOwner`
  assigns a path by its segments; a path no module claims falls to administration, so a new
  backend area fails until a module claims it.
- A request schema sends every required field and no undeclared one.
- A response schema reads only declared fields and does not insist on a field the backend may
  omit.
- Nested components are followed from the snapshot, so only operation-level schemas are listed.

A new module adds its owner segment to `operationOwner` and its own test. When the backend
contract changes, export `GET /openapi/v1.json` from the backend branch, drop the test-host
routes, save it under a new date, and point the helper at it.

## Ownership and transport

- `lib/api-routes.ts` owns route builders, including `/api/v1/users/*` session routes.
- `lib/api-client.ts` owns Axios transport, correlation headers, bearer integration,
  normalized failures, and cancellation. Pass query AbortSignals through reads.
- `lib/idempotency.ts` `sendCreate` posts creates with an `Idempotency-Key`. A retry
  with the same body after an unknown outcome (no response, 5xx, or 409
  `concurrency_conflict`) reuses the key, so the backend replays the first result.
  New create adapters use it instead of `api.post`.
- `lib/session/http-session-port.ts` adapts sessions/tokens. Tokens never enter
  query keys, server-data caches, notifications, or command snapshots.
- `lib/api-contracts.ts` owns only neutral UUID, integer/version, paging, and list
  input primitives. Properties owns Property and hierarchy response schemas in
  `features/properties/api`; Access owns the Property authority schema in
  `features/access/api`; Users owns account, directory, fixed-role and assignment
  schemas in `features/users/api/users.ts`.
- Resource status changes use one `PUT .../status` adapter per resource with
  `isActive`; a resource already in the requested state is returned unchanged.
- Feature API folders own commands and response validation. Parse resource identity,
  parent, activity, and revision before adoption. Keep business policy in the feature.
  Application composition joins modules through [documented interfaces](module-boundaries.md).

The Access API owns `GET /api/v1/properties/{propertyId}/access` and its response
contract. The app composes it with Properties discovery/detail reads. Shared
`lib/property-context.tsx` exposes a consumer projection; it does not import either
feature's response schema.

## Authority, revisions, and feedback

`PropertyContext.revalidateAuthority()` reads the actor once, then selected Property
access. The API validates requested Property identity; the coordinator validates the
actor/access pair before adopting it into the scoped cache. Scoped hierarchy commands
consume it; global Property create/lifecycle freshly verify global
`property.create`. Scoped hierarchy commands require `property.manage`.

Editors use `revalidateAuthority({ errorScope: 'caller' })` so failures stay
editor-owned and preserve mounted drafts. Authority reads do not fail the observed
Property access query. The default error scope and explicit `revalidate()` retain
context-wide error reporting. Account and access writes freshly verify an active
global Owner; Property authority cannot grant account administration.

Use the feature key factories (`features/<name>/api/<name>-keys.ts`) and named
refresh policies. `usersKeys.list` covers the global directory and its Property
filter. Profile, access and hierarchy edits target the acting actor/revision and
affected resources/parents. Account lifecycle and onboarding retain conservative
actor-wide refresh. Reverify authority after relevant mutations.

Invalid/no-op forms send no authority reads, commands, or notifications. API failures
use shared feedback once. Aggregate mutation-owned reads with
`withQueryFeedbackOwner` and all-settled refresh coordination. A committed write
with failed refresh stays successful: warn once, block further writes, never replay.
Forms omit inline recovery controls. Conflicts preserve drafts until the editor is
reopened or the page is refreshed. Unknown permission keys block
replacement writes; protected Owner mappings retain their read-only safeguards.

Bounded transport authentication recovery is separate from mutation retries;
automatic mutation retries remain disabled. Cancellation is not an API failure.
A refresh ends the session only when the server rejects the token or returns a
malformed response. Network failures, 429 and 5xx keep credentials and reject the
waiting request with that error. If this happens during startup, SessionProvider
reports `unavailable` and offers retry instead of redirecting to login.
See [state ownership](state-management.md) and [error handling](error-handling.md).
