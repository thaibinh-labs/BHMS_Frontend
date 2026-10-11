# Existing session API adaptation

Contract source: the supplied `openapi_backend.json` (OpenAPI 3.1.1,
`BHMS_Backend.Web | v1`, version 1.0.0), inspected on 2026-10-06. The backend
endpoint source has since moved these session operations under `/api/v1/users`;
the frontend follows the current route prefix below.

## Implemented boundary

The frontend integrates only these existing endpoints:

| Method | Endpoint             | Behavior                                                               |
| ------ | -------------------- | ---------------------------------------------------------------------- |
| POST   | `/api/v1/users/login`   | Send email/password, normalize tokens, then load current user.         |
| POST   | `/api/v1/users/refresh` | Send refreshToken, normalize rotated tokens, then reload current user. |
| POST   | `/api/v1/users/logout`  | Send `{}` with bearer authentication; always discard local tokens.     |
| GET    | `/api/v1/users/me`      | Validate the current-user response before exposing session state.      |

`CurrentActor` contains `id`, `displayName`, `isActive`,
`hasGlobalPropertyAccess`, `globalCapabilities`, and `accessVersion`.
Both identifiers are UUIDs. The old `roles` and `capabilities` fields are not
part of this response. Invalid responses and inactive accounts clear credentials.
Failed current-user requests also clear credentials and propagate the error.

Token responses accept omitted/null `tokenType` as Bearer, and numeric or integer
string `expiresIn`. Stored tokens use `tokenType: 'Bearer'` and a positive, safe
integer expiry in seconds. Unsupported token types, empty tokens, and invalid
expiry values are rejected. Storage remains tab-scoped sessionStorage under
`bhms.auth.tokens.v1`; malformed stored credentials are discarded.

The supplied OpenAPI does not declare the refresh response schema. The sibling
backend's `src/Web/Endpoints/Users.cs` returns `SignInHttpResult` using the bearer
scheme, confirming that refresh returns access/refresh tokens. The frontend
validates this response using the login token shape; an omitted schema does not
mean an empty refresh body. Login may return 401 despite that response being
absent from the supplied OpenAPI declarations.

Automatic 401 recovery and explicit refresh share one in-flight token request in
the default session. Each protected request is retried at most once. Login,
refresh, and logout do not recursively trigger token recovery.

## Shell behavior and deferred APIs

Capability helpers check global capabilities only. `hasGlobalPropertyAccess`
does not grant capabilities or identify a role.

One route policy drives desktop/mobile navigation and direct-route rendering.
Active users may view existing unavailable business placeholders, including staff
with empty global capabilities. This does not establish Property authorization.
Global administration requires one of the route's existing global capabilities.
The account menu displays the authenticated display name rather than a role.

I0–I2 now implement Property discovery/contextual access and dedicated access
administration lists/editors. Property mutations, Building/Floor, audit history,
other business modules, and two-factor UI remain unavailable. See
[the current integration record](../integration/current-api-integration.md). Fixtures use the
current-user wire shape and UUIDs; fixture account
labels select demo identities only and never authorize production behavior.

The example environment files use
`https://webapi-bhms_backend.dev.localhost:7296`, matching the supplied server.
Local `.env` files remain user-owned. Browser checks run with API mocking enabled.

## Evidence boundary

Contract inspection and mock-backed tests establish frontend adaptation.
They do not establish live backend authorization or integration.

The following is the earlier session-only verification on 2026-10-06 from `apps`;
I0–I2 verification and live blockers are tracked in the current integration record:

| Check                                                                            | Result                                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `yarn check-types`                                                               | Passed.                                                                         |
| `yarn vitest run --maxWorkers=2 --minWorkers=1`                                  | Passed: 124 tests in 26 files.                                                  |
| ESLint on changed TypeScript/TSX files                                           | Passed with no errors; six existing responsive Playwright conditional warnings. |
| `yarn build`                                                                     | Passed; existing bundle-size and Browserslist warnings remain.                  |
| `yarn playwright test e2e/application-shell.spec.ts --workers=2 --reporter=line` | Passed: 10 mock-backed Chromium/Edge scenarios.                                 |
| `git diff --check`                                                               | Passed.                                                                         |

Session tests cover all current-user loading paths, malformed/inactive accounts,
access revision replacement, normalized/rejected token responses, credential
cleanup, token rotation, concurrent explicit refresh, shared automatic/explicit
refresh, failed provider refresh, and logout failure. HTTP client tests confirm
one retry at most and no recursive recovery for session mutation endpoints.

Browser scenarios cover redirects, Owner/Manager/Cashier identities, unavailable
staff placeholders, global administration denial, account labels, logout,
mobile navigation, 375/768/1024/1440px layouts, and theme persistence. Request
tracking asserts that each scenario calls login and that every observed `/api/`
request belongs to the four existing session endpoints; the logout scenario also
asserts observed login, current-user, and logout calls. Refresh behavior is
verified through mock-backed HTTP/session tests rather than these browser flows.

The full unit suite still emits existing React `act` warnings in unrelated
DataTable and startup tests. The changed route-guard test no longer emits its
previous provider warning.
