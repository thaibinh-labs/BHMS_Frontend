# Frontend security boundaries

The frontend improves safe interaction and limits accidental disclosure. It is
not an authorization boundary: the backend must authenticate and authorize every
request using the released API and BHMS policy. Route metadata, Property context,
capability checks, and hidden controls do not prove server enforcement.

## Session and token handling

`lib/session/token-store.ts` currently stores validated bearer access and refresh
tokens in `sessionStorage`. `lib/session/http-session-port.ts` owns session
restore, sign-in/out, token refresh, and local token cleanup. `lib/api-client.ts`
attaches the bearer token and permits one bounded refresh/retry after a 401 where
the request is eligible. This documents the current implementation; it does not
make session storage equivalent to an HttpOnly cookie.

Tokens and credentials must not enter query keys, server-data caches, feedback,
notifications, or command snapshots. Account and own-password workflows keep
passwords in transient form state and clear them at workflow-defined completion
and dismissal boundaries. See [state ownership](../architecture/state-management.md).

## Authorization and cached data

The backend is authoritative. The application uses `route-catalog.ts` for route
presentation/authorization metadata and `PropertyContext` for current actor and
selected Property authority. Access editors revalidate authority before writes;
the current actor's access revision is opaque and compared as a whole. Do not
persist client capability snapshots as proof of authorization or infer global
account access from a Property role.

Query keys include actor identity and access revision. Session cache boundaries
cancel and remove data when that identity changes. Feature workflows keep their
own command policy and prevent stale authority from being used for a write. See
[module boundaries](../architecture/module-boundaries.md) and the
[API layer](../architecture/api-layer.md).

## Error and input handling

Render server-backed text through normal React rendering; do not introduce raw
HTML rendering for untrusted values. The shared feedback layer uses local copy
instead of displaying raw Problem Details. API response-validation errors do not
include the malformed payload. Never log request bodies or credentials as a
substitute for the current feedback/error contracts.

For current API behavior and acceptance limits, see
[current API integration](../integration/current-api-integration.md). This guide
does not authorize changes to token storage, backend authorization, or released
business contracts.
