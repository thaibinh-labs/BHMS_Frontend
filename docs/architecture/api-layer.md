# BHMS API layer

Current integration includes session, global Users, Access, and Property/Building/
Floor workflows. Earlier session-only guidance is historical. Use
[current integration](../integration/current-api-integration.md) and released
backend/specification contracts. Dated OpenAPI snapshots do not authorize new
endpoints. Audit remains unavailable without a released read contract.

## Ownership and transport

- `lib/api-routes.ts` owns route builders, including `/api/v1/users/*` session routes.
- `lib/api-client.ts` owns Axios transport, correlation headers, bearer integration,
  normalized failures, and cancellation. Pass query AbortSignals through reads.
- `lib/session/http-session-port.ts` adapts sessions/tokens. Tokens never enter
  query keys, server-data caches, notifications, or command snapshots.
- Feature API folders own commands and response validation. Parse resource identity,
  parent, activity, and revision before adoption. Keep business policy in the feature.
  Application composition joins modules through [documented interfaces](module-boundaries.md).

## Authority, revisions, and feedback

`PropertyContext.revalidateAuthority()` reads the actor once, then selected Property
access. The pair must still match the actor, Property, and revision. Scoped hierarchy
commands consume it; global Property create/lifecycle freshly verify global
`property.create`. Scoped hierarchy commands require `property.manage`.

Use `lib/query-keys.ts` factories and named refresh policies. Ordinary profile/
hierarchy edits target the acting actor/revision and affected resources/parents.
Access, roles, account lifecycle, and onboarding retain conservative actor-wide
refresh. Reverify authority after relevant mutations.

Invalid/no-op forms send no authority reads, commands, or notifications. API failures
use shared feedback once. Aggregate mutation-owned reads with
`withQueryFeedbackOwner` and all-settled refresh coordination. A committed write
with failed refresh stays successful: warn once, recover with reads, never replay.
Conflicts preserve drafts until explicit reload. Unknown permission keys block
replacement writes; protected Owner mappings retain their read-only safeguards.

Bounded transport authentication recovery is separate from mutation retries;
automatic mutation retries remain disabled. Cancellation is not an API failure.
See [state ownership](state-management.md) and [error handling](error-handling.md).
