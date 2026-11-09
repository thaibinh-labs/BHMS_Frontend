# BHMS API layer

Current integration includes session, global Users, Access, and Property/Building/
Floor workflows. Earlier session-only guidance is historical. Use
[current integration](../integration/current-api-integration.md) and released
backend/specification contracts. Dated OpenAPI snapshots do not authorize new
endpoints. Audit A0-A4 consume all four released Audit reads, including on-open event
inspection. Detail identity and scope are validated before adoption. See the
[Audit evidence](../evidence/audit-api-integration-verification.md).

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
  `features/properties/api`; Access owns authority, assignment, directory, role,
  and capability schemas in `features/access/api`; Users owns account request and
  response schemas in `features/users/api/users.ts`.
- `features/access/user-directory.ts` is the narrow collaboration interface for
  the global A01 directory schema and `listGlobalUsers` adapter. Users and global
  Access call this same adapter. `usersApi.list` remains a Users-facing alias.
  Property-scoped member reads remain Access-owned and use a distinct adapter.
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
and Access editors consume it; global Property create/lifecycle freshly verify global
`property.create`. Scoped hierarchy commands require `property.manage`.

Access editors use `revalidateAuthority({ errorScope: 'caller' })` so failures stay
editor-owned and preserve mounted drafts. Authority reads do not fail the observed
Property access query. The default error scope and explicit `revalidate()` retain
context-wide error reporting. Global Access editors freshly verify an active
global actor; Property authority cannot grant global account administration.

Use `lib/query-keys.ts` factories and named refresh policies. The global Users and
Access directories share the `usersKeys.list` actor/revision/input identity;
`accessKeys.users(actor, null, input)` delegates to that same factory. Scoped
Property-member keys remain Access-owned and Property-specific. Ordinary profile/
hierarchy edits target the acting actor/revision and affected resources/parents.
Access, roles, account lifecycle, and onboarding retain conservative actor-wide
refresh. Reverify authority after relevant mutations.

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
